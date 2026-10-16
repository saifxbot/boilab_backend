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

const ISSUER = `https://e2e-id/${randomUUID()}`;
const SUBJECT = `e2e-id-${randomUUID()}`;
const BEARER = 'Bearer e2e-id-token';
const READER_AUTH = {
  sub: SUBJECT,
  groups: [],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

describe('Identity actions (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let readerUserId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CognitoTokenVerifierService)
      .useValue({ verify: () => Promise.resolve(READER_AUTH) })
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

    const reader = await db.query<{ id: string }>(
      `INSERT INTO app_database.users (status, display_name) VALUES ('ACTIVE', 'Old Name') RETURNING id`,
    );
    readerUserId = reader.rows[0].id;
    await db.query(
      `INSERT INTO app_database.user_auth_identities (user_id, provider, issuer, subject)
       VALUES ($1, 'COGNITO', $2, $3)`,
      [readerUserId, ISSUER, SUBJECT],
    );
  });

  afterAll(async () => {
    if (db && readerUserId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query('DELETE FROM app_database.account_deletion_requests WHERE user_id = $1', [readerUserId]);
        await client.query('DELETE FROM app_database.sessions WHERE user_id = $1', [readerUserId]);
        await client.query('DELETE FROM app_database.user_auth_identities WHERE user_id = $1', [readerUserId]);
        await client.query('DELETE FROM app_database.users WHERE id = $1', [readerUserId]);
      });
    }
    await app?.close();
  });

  it('requires authentication for PATCH /me', async () => {
    await request(httpServer).patch('/api/v1/me').send({ displayName: 'x' }).expect(401);
  });

  it('updates the display name via PATCH /me', async () => {
    const res = await request(httpServer)
      .patch('/api/v1/me')
      .set('Authorization', BEARER)
      .send({ displayName: 'Reader Renamed' })
      .expect(200);
    expect((res.body as Envelope<{ displayName: string }>).data.displayName).toBe('Reader Renamed');
  });

  it('rejects an over-long display name (422)', async () => {
    await request(httpServer)
      .patch('/api/v1/me')
      .set('Authorization', BEARER)
      .send({ displayName: 'x'.repeat(101) })
      .expect(422);
  });

  it('logout returns 204 (idempotent)', async () => {
    await request(httpServer)
      .post('/api/v1/auth/logout')
      .set('Authorization', BEARER)
      .send({})
      .expect(204);
  });

  it('account-deletion requires an Idempotency-Key (428)', async () => {
    await request(httpServer)
      .post('/api/v1/me/account-deletion')
      .set('Authorization', BEARER)
      .send({ confirmation: true })
      .expect(428);
  });

  it('rejects account-deletion without confirmation (422)', async () => {
    await request(httpServer)
      .post('/api/v1/me/account-deletion')
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ confirmation: false })
      .expect(422);
  });

  it('requests account deletion and is idempotent for an active request', async () => {
    const first = await request(httpServer)
      .post('/api/v1/me/account-deletion')
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ confirmation: true, reason: 'leaving' })
      .expect(201);
    const req1 = (first.body as Envelope<{ id: string; status: string }>).data;
    expect(req1.status).toBe('REQUESTED');

    const second = await request(httpServer)
      .post('/api/v1/me/account-deletion')
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ confirmation: true })
      .expect(201);
    expect((second.body as Envelope<{ id: string }>).data.id).toBe(req1.id);

    const status = await request(httpServer)
      .get('/api/v1/me/account-deletion')
      .set('Authorization', BEARER)
      .expect(200);
    expect((status.body as Envelope<{ request: { id: string } | null }>).data.request?.id).toBe(req1.id);
  });
});
