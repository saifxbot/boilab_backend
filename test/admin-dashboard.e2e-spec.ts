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
const ISSUER = `https://e2e-dash/${randomUUID()}`;
const SUBJECT = `e2e-dash-${randomUUID()}`;
const BEARER = 'Bearer e2e-dash-token';
const FAKE_STAFF_AUTH = {
  sub: SUBJECT,
  groups: ['REVIEWER'],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

interface Dashboard {
  generatedAt: string;
  books: { total: number; byStatus: Record<string, number> };
  feedback: { total: number; openQueue: number; byStatus: Record<string, number> };
  users: { total: number; active: number; suspended: number; newLast7Days: number };
  jobs: { total: number; active: number; failed: number; byStatus: Record<string, number> };
}

describe('Admin Dashboard (e2e)', () => {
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
      [`e2e-d-${SHORT}`],
    );
    languageId = lang.rows[0].id;

    const book = await db.query<{ id: string }>(
      `
        INSERT INTO app_database.books
          (slug, title, title_normalized, description, source_language_id,
           reading_language_id, search_text_normalized, created_by_staff_id,
           updated_by_staff_id)
        VALUES ($1, 'Dash Book', 'dash book', 'x', $2, $2, 'dash book', $3, $3)
        RETURNING id
      `,
      [`e2e-d-${SHORT}`, languageId, staffProfileId],
    );
    bookId = book.rows[0].id;
  });

  afterAll(async () => {
    if (db && staffProfileId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query('DELETE FROM app_database.books WHERE id = $1', [
          bookId,
        ]);
        await client.query(
          'DELETE FROM app_database.languages WHERE id = $1',
          [languageId],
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

  it('returns an overview with all sections', async () => {
    const response = await request(httpServer)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', BEARER)
      .expect(200);

    const body = response.body as Envelope<Dashboard>;
    expect(typeof body.data.generatedAt).toBe('string');

    // Zero-filled status maps carry every known key.
    expect(Object.keys(body.data.books.byStatus)).toEqual(
      expect.arrayContaining(['DRAFT', 'PUBLISHED', 'ARCHIVED']),
    );
    expect(Object.keys(body.data.feedback.byStatus)).toEqual(
      expect.arrayContaining(['SUBMITTED', 'RESOLVED']),
    );
    expect(Object.keys(body.data.jobs.byStatus)).toEqual(
      expect.arrayContaining(['QUEUED', 'FAILED']),
    );

    // The seeded DRAFT book is counted.
    expect(body.data.books.total).toBeGreaterThanOrEqual(1);
    expect(body.data.books.byStatus.DRAFT).toBeGreaterThanOrEqual(1);

    // The seeded staff + its user are active.
    expect(body.data.users.total).toBeGreaterThanOrEqual(1);
    expect(body.data.users.active).toBeGreaterThanOrEqual(1);
  });

  it('requires staff auth (REVIEWER+)', async () => {
    await request(httpServer)
      .get('/api/v1/admin/dashboard')
      .expect(401);
  });
});
