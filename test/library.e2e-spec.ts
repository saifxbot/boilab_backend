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
import { StorageService } from '@app/storage/storage.service';
import { DatabaseService } from '@app/database/database.service';
import { AppModule } from '../apps/api/src/app.module';

process.env.REDIS_URL = '';

const SHORT = randomUUID().slice(0, 8);
const ISSUER = `https://e2e-lib/${randomUUID()}`;
const SUBJECT = `e2e-lib-${randomUUID()}`;
const BEARER = 'Bearer e2e-lib-token';
const READER_AUTH = {
  sub: SUBJECT,
  groups: [],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

describe('Library & Progress (e2e)', () => {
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

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CognitoTokenVerifierService)
      .useValue({ verify: () => Promise.resolve(READER_AUTH) })
      .overrideProvider(StorageService)
      .useValue({
        createProtectedContentUrl: () =>
          Promise.resolve({ url: 'https://signed/x', expiresAt: 'x', delivery: 's3' }),
      })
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
      [`e2e-l-${SHORT}`],
    );
    languageId = lang.rows[0].id;

    const insertBook = async (slug: string, status: string): Promise<string> => {
      const r = await db.query<{ id: string }>(
        `
          INSERT INTO app_database.books
            (slug, title, title_normalized, description, source_language_id,
             reading_language_id, search_text_normalized, status, published_at,
             created_by_staff_id, updated_by_staff_id)
          VALUES ($1, 'Lib Book', 'lib book', 'A book.', $2, $2, 'lib book',
                  $3, $4::timestamptz, $5, $5)
          RETURNING id
        `,
        [slug, languageId, status, status === 'PUBLISHED' ? new Date().toISOString() : null, staffProfileId],
      );
      return r.rows[0].id;
    };
    bookId = await insertBook(`lib-book-${SHORT}`, 'PUBLISHED');
    draftBookId = await insertBook(`lib-draft-${SHORT}`, 'DRAFT');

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
        await client.query('DELETE FROM app_database.reading_progress WHERE user_id = $1', [readerUserId]);
        await client.query('DELETE FROM app_database.user_library WHERE user_id = $1', [readerUserId]);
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

  it('requires authentication', async () => {
    await request(httpServer).get('/api/v1/me/library').expect(401);
  });

  it('starts empty', async () => {
    const res = await request(httpServer)
      .get('/api/v1/me/library')
      .set('Authorization', BEARER)
      .expect(200);
    expect((res.body as Envelope<{ data: unknown[]; page: { total: number } }>).data.page.total).toBe(0);
  });

  it('adds a book to the library (SAVED)', async () => {
    const res = await request(httpServer)
      .put(`/api/v1/me/library/${bookId}`)
      .set('Authorization', BEARER)
      .send({ status: 'SAVED' })
      .expect(200);
    const item = (res.body as Envelope<{ status: string; book: { id: string } }>).data;
    expect(item.status).toBe('SAVED');
    expect(item.book.id).toBe(bookId);
  });

  it('rejects an unpublished book', async () => {
    await request(httpServer)
      .put(`/api/v1/me/library/${draftBookId}`)
      .set('Authorization', BEARER)
      .send({ status: 'SAVED' })
      .expect(404);
  });

  it('saves and reads back reading progress, and reflects it in the library', async () => {
    const put = await request(httpServer)
      .put(`/api/v1/me/reading-progress/${bookId}`)
      .set('Authorization', BEARER)
      .send({
        locator: { href: 'ch1.xhtml', locations: { progression: 0.42 } },
        percentage: 42,
        bookVersion: '1.0',
        clientUpdatedAt: '2026-03-01T10:00:00Z',
      })
      .expect(200);
    const prog = (put.body as Envelope<{ percentage: number; bookVersion: string }>).data;
    expect(prog.percentage).toBe(42);
    expect(prog.bookVersion).toBe('1.0');

    const get = await request(httpServer)
      .get(`/api/v1/me/reading-progress/${bookId}`)
      .set('Authorization', BEARER)
      .expect(200);
    expect((get.body as Envelope<{ percentage: number }>).data.percentage).toBe(42);

    // Progress upgraded the library row to READING.
    const lib = await request(httpServer)
      .get('/api/v1/me/library?status=READING')
      .set('Authorization', BEARER)
      .expect(200);
    const items = (lib.body as Envelope<{ data: { book: { id: string } }[] }>).data.data;
    expect(items.some((i) => i.book.id === bookId)).toBe(true);
  });

  it('rejects progress with an unknown version (422)', async () => {
    await request(httpServer)
      .put(`/api/v1/me/reading-progress/${bookId}`)
      .set('Authorization', BEARER)
      .send({
        locator: { href: 'x' },
        percentage: 10,
        bookVersion: '9.9',
        clientUpdatedAt: '2026-03-02T10:00:00Z',
      })
      .expect(422);
  });

  it('ignores a stale progress update', async () => {
    const res = await request(httpServer)
      .put(`/api/v1/me/reading-progress/${bookId}`)
      .set('Authorization', BEARER)
      .send({
        locator: { href: 'older' },
        percentage: 5,
        bookVersion: '1.0',
        clientUpdatedAt: '2026-01-01T00:00:00Z',
      })
      .expect(200);
    // Stale update ignored: percentage stays at the newer 42.
    expect((res.body as Envelope<{ percentage: number }>).data.percentage).toBe(42);
  });

  it('summary reports counts', async () => {
    const res = await request(httpServer)
      .get('/api/v1/me/library/summary')
      .set('Authorization', BEARER)
      .expect(200);
    const summary = (res.body as Envelope<{ counts: { total: number; reading: number } }>).data;
    expect(summary.counts.total).toBeGreaterThanOrEqual(1);
    expect(summary.counts.reading).toBeGreaterThanOrEqual(1);
  });

  it('removes a book from the library (idempotent 204)', async () => {
    await request(httpServer)
      .delete(`/api/v1/me/library/${bookId}`)
      .set('Authorization', BEARER)
      .expect(204);
    await request(httpServer)
      .delete(`/api/v1/me/library/${bookId}`)
      .set('Authorization', BEARER)
      .expect(204);
  });
});
