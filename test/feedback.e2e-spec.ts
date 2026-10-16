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
const ISSUER = `https://e2e-fb/${randomUUID()}`;
const SUBJECT = `e2e-fb-${randomUUID()}`;
const BEARER = 'Bearer e2e-fb-token';
const READER_AUTH = {
  sub: SUBJECT,
  groups: [],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

describe('Feedback (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let staffUserId: string;
  let staffProfileId: string;
  let readerUserId: string;
  let languageId: string;
  let bookId: string;
  let draftBookId: string;
  let versionId: string;
  let categoryCreated = false;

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

    const staffUser = await db.query<{ id: string }>(
      `INSERT INTO app_database.users (status) VALUES ('ACTIVE') RETURNING id`,
    );
    staffUserId = staffUser.rows[0].id;
    const staff = await db.query<{ id: string }>(
      `INSERT INTO app_database.staff_profiles (user_id, status) VALUES ($1, 'ACTIVE') RETURNING id`,
      [staffUserId],
    );
    staffProfileId = staff.rows[0].id;

    const reader = await db.query<{ id: string }>(
      `INSERT INTO app_database.users (status) VALUES ('ACTIVE') RETURNING id`,
    );
    readerUserId = reader.rows[0].id;
    await db.query(
      `INSERT INTO app_database.user_auth_identities (user_id, provider, issuer, subject)
       VALUES ($1, 'COGNITO', $2, $3)`,
      [readerUserId, ISSUER, SUBJECT],
    );

    const lang = await db.query<{ id: string }>(
      `INSERT INTO app_database.languages (code, name) VALUES ($1, 'E2E Lang') RETURNING id`,
      [`e2e-f-${SHORT}`],
    );
    languageId = lang.rows[0].id;

    // Ensure a TYPO category exists (seeded or created here).
    const cat = await db.query<{ id: string }>(
      `INSERT INTO app_database.feedback_categories (code, label, display_order)
       VALUES ('TYPO', 'Typo', 1)
       ON CONFLICT (code) DO NOTHING
       RETURNING id`,
    );
    categoryCreated = (cat.rowCount ?? 0) > 0;

    const insertBook = async (slug: string, status: string): Promise<string> => {
      const r = await db.query<{ id: string }>(
        `
          INSERT INTO app_database.books
            (slug, title, title_normalized, description, source_language_id,
             reading_language_id, search_text_normalized, status, published_at,
             created_by_staff_id, updated_by_staff_id)
          VALUES ($1, 'FB Book', 'fb book', 'A book.', $2, $2, 'fb book',
                  $3, $4::timestamptz, $5, $5)
          RETURNING id
        `,
        [slug, languageId, status, status === 'PUBLISHED' ? new Date().toISOString() : null, staffProfileId],
      );
      return r.rows[0].id;
    };
    bookId = await insertBook(`fb-book-${SHORT}`, 'PUBLISHED');
    draftBookId = await insertBook(`fb-draft-${SHORT}`, 'DRAFT');

    const version = await db.query<{ id: string }>(
      `
        INSERT INTO app_database.book_versions
          (book_id, version_label, status, format, validation_state, activated_at, created_by_staff_id)
        VALUES ($1, '1.0', 'ACTIVE', 'EPUB3', 'CLEAN', now(), $2)
        RETURNING id
      `,
      [bookId, staffProfileId],
    );
    versionId = version.rows[0].id;
    await db.query(`UPDATE app_database.books SET current_version_id = $1 WHERE id = $2`, [
      versionId,
      bookId,
    ]);
  });

  afterAll(async () => {
    if (db && bookId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        const ids = [bookId, draftBookId];
        await client.query(
          `DELETE FROM app_database.feedback_status_history
             WHERE feedback_id IN (SELECT id FROM app_database.feedback WHERE user_id = $1)`,
          [readerUserId],
        );
        await client.query('DELETE FROM app_database.feedback WHERE user_id = $1', [readerUserId]);
        if (categoryCreated) {
          await client.query(`DELETE FROM app_database.feedback_categories WHERE code = 'TYPO'`);
        }
        await client.query('UPDATE app_database.books SET current_version_id = NULL WHERE id = ANY($1::uuid[])', [ids]);
        await client.query('DELETE FROM app_database.book_versions WHERE book_id = ANY($1::uuid[])', [ids]);
        await client.query('DELETE FROM app_database.books WHERE id = ANY($1::uuid[])', [ids]);
        await client.query('DELETE FROM app_database.languages WHERE id = $1', [languageId]);
        await client.query('DELETE FROM app_database.user_auth_identities WHERE user_id = $1', [readerUserId]);
        await client.query('DELETE FROM app_database.staff_profiles WHERE id = $1', [staffProfileId]);
        await client.query('DELETE FROM app_database.users WHERE id = ANY($1::uuid[])', [
          [readerUserId, staffUserId],
        ]);
      });
    }
    await app?.close();
  });

  const body = (overrides: Record<string, unknown> = {}) => ({
    bookId,
    bookVersion: '1.0',
    locator: { href: 'ch1.xhtml' },
    selectedText: 'teh',
    issueType: 'TYPO',
    suggestedCorrection: 'the',
    ...overrides,
  });

  it('exposes categories publicly', async () => {
    const res = await request(httpServer).get('/api/v1/feedback/categories').expect(200);
    const cats = (res.body as Envelope<{ categories: { code: string }[] }>).data.categories;
    expect(cats.some((c) => c.code === 'TYPO')).toBe(true);
  });

  it('requires an Idempotency-Key to submit (428)', async () => {
    await request(httpServer)
      .post('/api/v1/feedback')
      .set('Authorization', BEARER)
      .send(body())
      .expect(428);
  });

  it('submits feedback and lists it with status history', async () => {
    const create = await request(httpServer)
      .post('/api/v1/feedback')
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send(body())
      .expect(201);
    const fb = (create.body as Envelope<{ id: string; status: string; issueType: string }>).data;
    expect(fb.status).toBe('SUBMITTED');
    expect(fb.issueType).toBe('TYPO');

    const list = await request(httpServer)
      .get('/api/v1/me/feedback')
      .set('Authorization', BEARER)
      .expect(200);
    expect((list.body as Envelope<{ page: { total: number } }>).data.page.total).toBe(1);

    const detail = await request(httpServer)
      .get(`/api/v1/me/feedback/${fb.id}`)
      .set('Authorization', BEARER)
      .expect(200);
    const d = (detail.body as Envelope<{ statusHistory: { toStatus: string }[] }>).data;
    expect(d.statusHistory[0].toStatus).toBe('SUBMITTED');
  });

  it('rejects an unknown issue type (422)', async () => {
    await request(httpServer)
      .post('/api/v1/feedback')
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send(body({ issueType: 'NOT_A_TYPE' }))
      .expect(422);
  });

  it('404s feedback for a draft book', async () => {
    await request(httpServer)
      .post('/api/v1/feedback')
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send(body({ bookId: draftBookId }))
      .expect(404);
  });
});
