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
const ISSUER = `https://e2e-tax/${randomUUID()}`;
const SUBJECT = `e2e-tax-${randomUUID()}`;
const BEARER = 'Bearer e2e-tax-token';
const FAKE_STAFF_AUTH = {
  sub: SUBJECT,
  groups: ['EDITOR'],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

interface TaxItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  archivedAt: string | null;
  revision: number;
}

describe('Admin Taxonomy (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let userId: string;
  let staffProfileId: string;
  let genreId: string;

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

    const user = await db.query<{ id: string }>(
      `INSERT INTO app_database.users (status) VALUES ('ACTIVE') RETURNING id`,
    );
    userId = user.rows[0].id;
    await db.query(
      `INSERT INTO app_database.user_auth_identities (user_id, provider, issuer, subject)
       VALUES ($1, 'COGNITO', $2, $3)`,
      [userId, ISSUER, SUBJECT],
    );
    const staff = await db.query<{ id: string }>(
      `INSERT INTO app_database.staff_profiles (user_id, status) VALUES ($1, 'ACTIVE') RETURNING id`,
      [userId],
    );
    staffProfileId = staff.rows[0].id;
  });

  afterAll(async () => {
    if (db && staffProfileId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query(
          'DELETE FROM app_database.audit_logs WHERE actor_staff_profile_id = $1',
          [staffProfileId],
        );
        for (const table of ['genres', 'themes', 'moods']) {
          await client.query(
            `DELETE FROM app_database.${table} WHERE slug LIKE $1`,
            [`e2e-${SHORT}%`],
          );
        }
        await client.query(
          'DELETE FROM app_database.staff_profiles WHERE id = $1',
          [staffProfileId],
        );
        await client.query(
          'DELETE FROM app_database.user_auth_identities WHERE user_id = $1',
          [userId],
        );
        await client.query('DELETE FROM app_database.users WHERE id = $1', [
          userId,
        ]);
      });
    }
    await app?.close();
  });

  it('creates a genre (real slug + normalized unique name)', async () => {
    const response = await request(httpServer)
      .post('/api/v1/admin/genres')
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ name: `E2E ${SHORT} Horror`, description: 'Scary stories.' })
      .expect(201);

    const body = response.body as Envelope<TaxItem>;
    expect(body.data.slug).toContain(`e2e-${SHORT}`);
    expect(body.data.isActive).toBe(true);
    expect(body.data.revision).toBe(1);
    genreId = body.data.id;
  });

  it('returns detail with an ETag', async () => {
    const response = await request(httpServer)
      .get(`/api/v1/admin/genres/${genreId}`)
      .set('Authorization', BEARER)
      .expect(200);
    expect(response.headers.etag).toBe('"1"');
  });

  it('rejects a duplicate name with 409', async () => {
    await request(httpServer)
      .post('/api/v1/admin/genres')
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ name: `E2E ${SHORT} Horror` })
      .expect(409);
  });

  it('requires If-Match on update (428)', async () => {
    await request(httpServer)
      .patch(`/api/v1/admin/genres/${genreId}`)
      .set('Authorization', BEARER)
      .send({ description: 'x' })
      .expect(428);
  });

  it('rejects a stale If-Match (412)', async () => {
    await request(httpServer)
      .patch(`/api/v1/admin/genres/${genreId}`)
      .set('Authorization', BEARER)
      .set('If-Match', '"99"')
      .send({ description: 'x' })
      .expect(412);
  });

  it('updates, archives via isActive=false, and bumps the revision', async () => {
    const response = await request(httpServer)
      .patch(`/api/v1/admin/genres/${genreId}`)
      .set('Authorization', BEARER)
      .set('If-Match', '"1"')
      .send({ description: 'Updated.', isActive: false })
      .expect(200);

    expect(response.headers.etag).toBe('"2"');
    const body = response.body as Envelope<TaxItem>;
    expect(body.data.description).toBe('Updated.');
    expect(body.data.isActive).toBe(false);
    expect(body.data.archivedAt).not.toBeNull();
  });

  it('lists genres filtered to archived', async () => {
    const response = await request(httpServer)
      .get('/api/v1/admin/genres?isActive=false&limit=100')
      .set('Authorization', BEARER)
      .expect(200);
    const body = response.body as {
      data: TaxItem[];
      page: { total: number };
    };
    expect(body.data.some((g) => g.id === genreId)).toBe(true);
  });

  it('restores via the dedicated endpoint', async () => {
    const response = await request(httpServer)
      .post(`/api/v1/admin/genres/${genreId}/restore`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .expect(200);
    const body = response.body as Envelope<TaxItem>;
    expect(body.data.isActive).toBe(true);
    expect(body.data.archivedAt).toBeNull();
    expect(body.data.revision).toBe(3);
  });

  it('archives via the dedicated endpoint', async () => {
    const response = await request(httpServer)
      .post(`/api/v1/admin/genres/${genreId}/archive`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .expect(200);
    const body = response.body as Envelope<TaxItem>;
    expect(body.data.isActive).toBe(false);
    expect(body.data.archivedAt).not.toBeNull();
    expect(body.data.revision).toBe(4);
  });

  it('returns 404 archiving a missing term', async () => {
    await request(httpServer)
      .post(`/api/v1/admin/genres/${randomUUID()}/archive`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .expect(404);
  });

  it('exposes theme and mood routes too', async () => {
    for (const kind of ['themes', 'moods']) {
      await request(httpServer)
        .post(`/api/v1/admin/${kind}`)
        .set('Authorization', BEARER)
        .set('Idempotency-Key', randomUUID())
        .send({ name: `E2E ${SHORT} ${kind}` })
        .expect(201);
    }
  });

  it('rejects a create without an Idempotency-Key (428)', async () => {
    await request(httpServer)
      .post('/api/v1/admin/genres')
      .set('Authorization', BEARER)
      .send({ name: `E2E ${SHORT} NoKey` })
      .expect(428);
  });
});
