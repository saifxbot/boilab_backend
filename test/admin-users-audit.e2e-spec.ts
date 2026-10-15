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

const ISSUER = `https://e2e-ua/${randomUUID()}`;
const SUBJECT = `e2e-ua-${randomUUID()}`;
const BEARER = 'Bearer e2e-ua-token';
const FAKE_STAFF_AUTH = {
  sub: SUBJECT,
  groups: ['ADMIN'],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

describe('Admin Users + Audit (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let staffUserId: string;
  let staffProfileId: string;
  let targetUserId: string;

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

    // A user status change re-asserts the global "at least one ACTIVE
    // SUPER_ADMIN" invariant (deferred constraint trigger on users), so the
    // suspend/unsuspend tests need one to exist. Make this staff that admin.
    await db.query(
      `INSERT INTO app_database.roles (key, name, is_system, is_active)
       VALUES ('SUPER_ADMIN', 'Super Admin', true, true)
       ON CONFLICT (key) DO NOTHING`,
    );
    const role = await db.query<{ id: string }>(
      `SELECT id FROM app_database.roles WHERE key = 'SUPER_ADMIN'`,
    );
    await db.query(
      `INSERT INTO app_database.role_assignments (staff_profile_id, role_id)
       VALUES ($1, $2)`,
      [staffProfileId, role.rows[0].id],
    );

    const target = await db.query<{ id: string }>(
      `INSERT INTO app_database.users (email, normalized_email, display_name, status)
       VALUES ($1, $1, 'Target User', 'ACTIVE') RETURNING id`,
      [`e2e-target-${randomUUID()}@example.com`],
    );
    targetUserId = target.rows[0].id;
  });

  afterAll(async () => {
    if (db && staffProfileId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query(
          'DELETE FROM app_database.audit_logs WHERE actor_staff_profile_id = $1',
          [staffProfileId],
        );
        await client.query(
          'DELETE FROM app_database.role_assignments WHERE staff_profile_id = $1',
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
        await client.query(
          'DELETE FROM app_database.users WHERE id = ANY($1::uuid[])',
          [[staffUserId, targetUserId]],
        );
      });
    }
    await app?.close();
  });

  it('lists users including the target', async () => {
    const response = await request(httpServer)
      .get('/api/v1/admin/users?limit=50')
      .set('Authorization', BEARER)
      .expect(200);
    const body = response.body as {
      data: { id: string }[];
      page: { total: number };
    };
    expect(body.data.some((u) => u.id === targetUserId)).toBe(true);
  });

  it('returns user detail with identities array', async () => {
    const response = await request(httpServer)
      .get(`/api/v1/admin/users/${targetUserId}`)
      .set('Authorization', BEARER)
      .expect(200);
    const body = response.body as Envelope<{
      status: string;
      identities: unknown[];
      isStaff: boolean;
    }>;
    expect(body.data.status).toBe('ACTIVE');
    expect(Array.isArray(body.data.identities)).toBe(true);
    expect(body.data.isStaff).toBe(false);
  });

  it('returns 404 for a missing user', async () => {
    await request(httpServer)
      .get(`/api/v1/admin/users/${randomUUID()}`)
      .set('Authorization', BEARER)
      .expect(404);
  });

  it('suspends then unsuspends the user', async () => {
    const suspended = await request(httpServer)
      .post(`/api/v1/admin/users/${targetUserId}/suspend`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ reason: 'e2e abuse' })
      .expect(200);
    expect((suspended.body as Envelope<{ status: string }>).data.status).toBe(
      'SUSPENDED',
    );

    const restored = await request(httpServer)
      .post(`/api/v1/admin/users/${targetUserId}/unsuspend`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .expect(200);
    const body = restored.body as Envelope<{
      status: string;
      statusReason: string | null;
    }>;
    expect(body.data.status).toBe('ACTIVE');
    expect(body.data.statusReason).toBeNull();
  });

  it('requires an Idempotency-Key to suspend (428)', async () => {
    await request(httpServer)
      .post(`/api/v1/admin/users/${targetUserId}/suspend`)
      .set('Authorization', BEARER)
      .send({ reason: 'x' })
      .expect(428);
  });

  it('exposes the suspend/unsuspend actions in the audit log', async () => {
    const response = await request(httpServer)
      .get(
        `/api/v1/admin/audit-logs?resourceType=user&resourceId=${targetUserId}&limit=50`,
      )
      .set('Authorization', BEARER)
      .expect(200);
    const body = response.body as {
      data: { id: string; action: string }[];
    };
    const actions = body.data.map((e) => e.action);
    expect(actions).toEqual(expect.arrayContaining(['USER_SUSPENDED']));

    const first = body.data[0];
    const detail = await request(httpServer)
      .get(`/api/v1/admin/audit-logs/${first.id}`)
      .set('Authorization', BEARER)
      .expect(200);
    expect(
      (detail.body as Envelope<{ resourceType: string }>).data.resourceType,
    ).toBe('user');
  });

  it('returns 404 for a missing audit entry', async () => {
    await request(httpServer)
      .get(`/api/v1/admin/audit-logs/${randomUUID()}`)
      .set('Authorization', BEARER)
      .expect(404);
  });
});
