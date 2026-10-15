import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import {
  HttpStatus,
  type INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { CognitoTokenVerifierService } from '@app/auth/cognito-token-verifier.service';
import { DatabaseService } from '@app/database/database.service';
import { AppModule } from '../apps/api/src/app.module';

process.env.REDIS_URL = '';

const SHORT = randomUUID().slice(0, 8);
const CODE = `qa${SHORT}`;
const ISSUER = `https://e2e-lang/${randomUUID()}`;
const SUBJECT = `e2e-lang-${randomUUID()}`;
const BEARER = 'Bearer e2e-lang-token';
const FAKE_STAFF_AUTH = {
  sub: SUBJECT,
  groups: ['EDITOR'],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

interface LanguageItem {
  id: string;
  code: string;
  isActive: boolean;
  revision: number;
}

describe('Languages (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let staffUserId: string;
  let staffProfileId: string;
  let languageId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CognitoTokenVerifierService)
      .useValue({ verify: () => Promise.resolve(FAKE_STAFF_AUTH) })
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1', {
      exclude: ['health/live', 'health/ready', 'metrics'],
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      }),
    );
    await app.init();
    httpServer = app.getHttpServer() as Server;
    db = moduleRef.get(DatabaseService);

    const staffUser = await db.query<{ id: string }>(
      `INSERT INTO app_database.users (status) VALUES ('ACTIVE') RETURNING id`,
    );
    staffUserId = staffUser.rows[0].id;
    await db.query(
      `INSERT INTO app_database.user_auth_identities (user_id, provider, issuer, subject)
       VALUES ($1, 'COGNITO', $2, $3)`,
      [staffUserId, ISSUER, SUBJECT],
    );
    const staff = await db.query<{ id: string }>(
      `INSERT INTO app_database.staff_profiles (user_id, status) VALUES ($1, 'ACTIVE') RETURNING id`,
      [staffUserId],
    );
    staffProfileId = staff.rows[0].id;
  });

  afterAll(async () => {
    if (db && staffProfileId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query(
          'DELETE FROM app_database.languages WHERE lower(code) LIKE lower($1)',
          [`qa${SHORT}%`],
        );
        await client.query(
          'DELETE FROM app_database.audit_logs WHERE actor_staff_profile_id = $1',
          [staffProfileId],
        );
        await client.query(
          'DELETE FROM app_database.staff_profiles WHERE id = $1',
          [staffProfileId],
        );
        await client.query(
          'DELETE FROM app_database.user_auth_identities WHERE user_id = $1',
          [staffUserId],
        );
        await client.query('DELETE FROM app_database.users WHERE id = $1', [
          staffUserId,
        ]);
      });
    }
    await app?.close();
  });

  it('creates a language', async () => {
    const response = await request(httpServer)
      .post('/api/v1/admin/languages')
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ code: CODE, name: 'E2E Lang', nativeName: 'ভাষা' })
      .expect(201);
    const body = response.body as Envelope<LanguageItem>;
    expect(body.data.code).toBe(CODE);
    expect(body.data.isActive).toBe(true);
    languageId = body.data.id;
  });

  it('exposes the active language on the public endpoint (no auth)', async () => {
    const response = await request(httpServer)
      .get('/api/v1/languages')
      .expect(200);
    const body = response.body as { data: { code: string }[] };
    expect(body.data.some((l) => l.code === CODE)).toBe(true);
  });

  it('rejects a duplicate code case-insensitively (409)', async () => {
    await request(httpServer)
      .post('/api/v1/admin/languages')
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ code: CODE.toUpperCase(), name: 'Dup' })
      .expect(409);
  });

  it('returns detail with an ETag', async () => {
    const response = await request(httpServer)
      .get(`/api/v1/admin/languages/${languageId}`)
      .set('Authorization', BEARER)
      .expect(200);
    expect(response.headers.etag).toBe('"1"');
  });

  it('requires If-Match on update (428)', async () => {
    await request(httpServer)
      .patch(`/api/v1/admin/languages/${languageId}`)
      .set('Authorization', BEARER)
      .send({ name: 'Nope' })
      .expect(428);
  });

  it('archives via PATCH isActive=false and bumps the revision', async () => {
    const response = await request(httpServer)
      .patch(`/api/v1/admin/languages/${languageId}`)
      .set('Authorization', BEARER)
      .set('If-Match', '"1"')
      .send({ isActive: false })
      .expect(200);
    expect(response.headers.etag).toBe('"2"');
    const body = response.body as Envelope<LanguageItem & { archivedAt: string | null }>;
    expect(body.data.isActive).toBe(false);
    expect(body.data.archivedAt).not.toBeNull();
  });

  it('hides the archived language from the public endpoint', async () => {
    const response = await request(httpServer)
      .get('/api/v1/languages')
      .expect(200);
    const body = response.body as { data: { code: string }[] };
    expect(body.data.some((l) => l.code === CODE)).toBe(false);
  });

  it('still lists it for admins filtered to inactive', async () => {
    const response = await request(httpServer)
      .get('/api/v1/admin/languages?isActive=false&limit=200')
      .set('Authorization', BEARER)
      .expect(200);
    const body = response.body as { data: { id: string }[] };
    expect(body.data.some((l) => l.id === languageId)).toBe(true);
  });

  it('returns 404 for a missing language', async () => {
    await request(httpServer)
      .get(`/api/v1/admin/languages/${randomUUID()}`)
      .set('Authorization', BEARER)
      .expect(404);
  });
});
