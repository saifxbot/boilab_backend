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
const ISSUER = `https://e2e-ps/${randomUUID()}`;
const SUBJECT = `e2e-ps-${randomUUID()}`;
const BEARER = 'Bearer e2e-ps-token';
const FAKE_STAFF_AUTH = {
  sub: SUBJECT,
  groups: ['EDITOR'],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

interface Settings {
  configured: boolean;
  enabled: boolean;
  mode: string;
  percentage: number | null;
  revision: number;
}

describe('Admin Book Preview Settings (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let staffUserId: string;
  let staffProfileId: string;
  let languageId: string;
  let bookId: string;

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

    const lang = await db.query<{ id: string }>(
      `INSERT INTO app_database.languages (code, name) VALUES ($1, 'E2E Lang') RETURNING id`,
      [`e2e-ps-${SHORT}`],
    );
    languageId = lang.rows[0].id;

    const book = await db.query<{ id: string }>(
      `
        INSERT INTO app_database.books
          (slug, title, title_normalized, description, source_language_id,
           reading_language_id, search_text_normalized, created_by_staff_id,
           updated_by_staff_id)
        VALUES ($1, 'PS Book', 'ps book', 'x', $2, $2, 'ps book', $3, $3)
        RETURNING id
      `,
      [`e2e-ps-${SHORT}`, languageId, staffProfileId],
    );
    bookId = book.rows[0].id;
  });

  afterAll(async () => {
    if (db && staffProfileId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query(
          'DELETE FROM app_database.preview_settings WHERE book_id = $1',
          [bookId],
        );
        await client.query('DELETE FROM app_database.books WHERE id = $1', [
          bookId,
        ]);
        await client.query(
          'DELETE FROM app_database.languages WHERE id = $1',
          [languageId],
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

  it('returns unconfigured defaults before any settings exist', async () => {
    const response = await request(httpServer)
      .get(`/api/v1/admin/books/${bookId}/preview-settings`)
      .set('Authorization', BEARER)
      .expect(200);
    const body = response.body as Envelope<Settings>;
    expect(body.data.configured).toBe(false);
    expect(body.data.revision).toBe(0);
    // No strong revision ETag is emitted until settings are configured.
    expect(response.headers.etag).not.toBe('"0"');
  });

  it('creates settings via PUT (no If-Match needed first time)', async () => {
    const response = await request(httpServer)
      .put(`/api/v1/admin/books/${bookId}/preview-settings`)
      .set('Authorization', BEARER)
      .send({ enabled: true, mode: 'PERCENTAGE', percentage: 25 })
      .expect(200);
    expect(response.headers.etag).toBe('"1"');
    const body = response.body as Envelope<Settings>;
    expect(body.data.configured).toBe(true);
    expect(body.data.percentage).toBe(25);
  });

  it('rejects PERCENTAGE mode without percentage (422)', async () => {
    await request(httpServer)
      .put(`/api/v1/admin/books/${bookId}/preview-settings`)
      .set('Authorization', BEARER)
      .set('If-Match', '"1"')
      .send({ enabled: true, mode: 'PERCENTAGE' })
      .expect(422);
  });

  it('requires If-Match once settings exist (428)', async () => {
    await request(httpServer)
      .put(`/api/v1/admin/books/${bookId}/preview-settings`)
      .set('Authorization', BEARER)
      .send({ enabled: false, mode: 'PERCENTAGE', percentage: 10 })
      .expect(428);
  });

  it('rejects a stale If-Match (412)', async () => {
    await request(httpServer)
      .put(`/api/v1/admin/books/${bookId}/preview-settings`)
      .set('Authorization', BEARER)
      .set('If-Match', '"99"')
      .send({ enabled: false, mode: 'PERCENTAGE', percentage: 10 })
      .expect(412);
  });

  it('switches to RANGE mode with a correct If-Match', async () => {
    const response = await request(httpServer)
      .put(`/api/v1/admin/books/${bookId}/preview-settings`)
      .set('Authorization', BEARER)
      .set('If-Match', '"1"')
      .send({
        enabled: true,
        mode: 'RANGE',
        rangeStartLocator: { cfi: '/6/2' },
        rangeEndLocator: { cfi: '/6/8' },
      })
      .expect(200);
    expect(response.headers.etag).toBe('"2"');
    const body = response.body as Envelope<Settings & { percentage: number | null }>;
    expect(body.data.mode).toBe('RANGE');
    expect(body.data.percentage).toBeNull();
  });

  it('returns 404 for a missing book', async () => {
    await request(httpServer)
      .get(`/api/v1/admin/books/${randomUUID()}/preview-settings`)
      .set('Authorization', BEARER)
      .expect(404);
  });
});
