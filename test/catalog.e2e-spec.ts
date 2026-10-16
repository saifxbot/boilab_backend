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
const ISSUER = `https://e2e-cat/${randomUUID()}`;
const SUBJECT = `e2e-cat-${randomUUID()}`;
const BEARER = 'Bearer e2e-cat-token';
const READER_AUTH = {
  sub: SUBJECT,
  groups: [],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

const CHECKSUM = '0'.repeat(64);

describe('Catalog (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let staffUserId: string;
  let staffProfileId: string;
  let readerUserId: string;
  let languageId: string;
  let authorId: string;
  let genreId: string;
  let genreSlug: string;
  let bookId: string;
  let draftBookId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CognitoTokenVerifierService)
      .useValue({ verify: () => Promise.resolve(READER_AUTH) })
      .overrideProvider(StorageService)
      .useValue({
        createProtectedContentUrl: () =>
          Promise.resolve({
            url: 'https://signed.example/x',
            expiresAt: '2026-01-01T00:05:00Z',
            delivery: 's3',
          }),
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

    // Reader user whose Cognito identity the fake verifier returns.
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
      [`e2e-c-${SHORT}`],
    );
    languageId = lang.rows[0].id;

    const author = await db.query<{ id: string }>(
      `INSERT INTO app_database.authors (name, normalized_name, slug) VALUES ('Cat Author', 'cat author', $1) RETURNING id`,
      [`cat-author-${SHORT}`],
    );
    authorId = author.rows[0].id;

    genreSlug = `cat-genre-${SHORT}`;
    const genre = await db.query<{ id: string }>(
      `INSERT INTO app_database.genres (name, normalized_name, slug) VALUES ('Cat Genre', $1, $1) RETURNING id`,
      [genreSlug],
    );
    genreId = genre.rows[0].id;

    const insertBook = async (
      slug: string,
      status: string,
    ): Promise<string> => {
      const r = await db.query<{ id: string }>(
        `
          INSERT INTO app_database.books
            (slug, title, title_normalized, description, source_language_id,
             reading_language_id, search_text_normalized, status, published_at,
             created_by_staff_id, updated_by_staff_id)
          VALUES ($1, 'Cat Book', 'cat book', 'A book.', $2, $2, 'cat book',
                  $3, $4::timestamptz, $5, $5)
          RETURNING id
        `,
        [
          slug,
          languageId,
          status,
          status === 'PUBLISHED' ? new Date().toISOString() : null,
          staffProfileId,
        ],
      );
      return r.rows[0].id;
    };
    bookId = await insertBook(`cat-book-${SHORT}`, 'PUBLISHED');
    draftBookId = await insertBook(`cat-draft-${SHORT}`, 'DRAFT');

    await db.query(
      `INSERT INTO app_database.book_authors (book_id, author_id, role, display_order) VALUES ($1, $2, 'AUTHOR', 0)`,
      [bookId, authorId],
    );
    await db.query(
      `INSERT INTO app_database.book_genres (book_id, genre_id) VALUES ($1, $2)`,
      [bookId, genreId],
    );
    await db.query(
      `INSERT INTO app_database.book_files
         (book_id, role, status, is_primary, s3_bucket, s3_key, file_name,
          content_type, size_bytes, checksum_sha256)
       VALUES
         ($1, 'COVER', 'ACTIVE', true, 'b', $2, 'c.jpg', 'image/jpeg', 100, $4),
         ($1, 'PREVIEW', 'ACTIVE', false, 'b', $3, 's.epub', 'application/epub+zip', 100, $4)`,
      [bookId, `covers/${SHORT}.jpg`, `samples/${SHORT}.epub`, CHECKSUM],
    );
    await db.query(
      `INSERT INTO app_database.preview_settings (book_id, enabled, mode, percentage)
       VALUES ($1, true, 'PERCENTAGE', 10)`,
      [bookId],
    );
  });

  afterAll(async () => {
    if (db && bookId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        for (const id of [bookId, draftBookId]) {
          await client.query('DELETE FROM app_database.book_files WHERE book_id = $1', [id]);
          await client.query('DELETE FROM app_database.book_authors WHERE book_id = $1', [id]);
          await client.query('DELETE FROM app_database.book_genres WHERE book_id = $1', [id]);
          await client.query('DELETE FROM app_database.preview_settings WHERE book_id = $1', [id]);
          await client.query('DELETE FROM app_database.books WHERE id = $1', [id]);
        }
        await client.query('DELETE FROM app_database.genres WHERE id = $1', [genreId]);
        await client.query('DELETE FROM app_database.authors WHERE id = $1', [authorId]);
        await client.query('DELETE FROM app_database.languages WHERE id = $1', [languageId]);
        await client.query('DELETE FROM app_database.staff_profiles WHERE id = $1', [staffProfileId]);
        await client.query(
          'DELETE FROM app_database.user_auth_identities WHERE user_id = $1',
          [readerUserId],
        );
        await client.query('DELETE FROM app_database.users WHERE id = ANY($1::uuid[])', [
          [staffUserId, readerUserId],
        ]);
      });
    }
    await app?.close();
  });

  it('lists active genres with published counts (public)', async () => {
    const res = await request(httpServer).get('/api/v1/genres').expect(200);
    const genre = (res.body as { data: { id: string; bookCount: number }[] }).data.find(
      (g) => g.id === genreId,
    );
    expect(genre?.bookCount).toBeGreaterThanOrEqual(1);
  });

  it('lists and fetches authors (public)', async () => {
    const list = await request(httpServer).get('/api/v1/authors?limit=50').expect(200);
    expect((list.body as { data: { id: string }[] }).data.some((a) => a.id === authorId)).toBe(true);

    await request(httpServer).get(`/api/v1/authors/${authorId}`).expect(200);
    await request(httpServer).get(`/api/v1/authors/${randomUUID()}`).expect(404);
  });

  it('exposes the translators route', async () => {
    await request(httpServer).get('/api/v1/translators').expect(200);
  });

  it('lists published books with signed covers', async () => {
    const res = await request(httpServer).get('/api/v1/books?limit=50').expect(200);
    const book = (res.body as { data: { id: string; coverUrl: string | null }[] }).data.find(
      (b) => b.id === bookId,
    );
    expect(book?.coverUrl).toBe('https://signed.example/x');
  });

  it('filters books by genre slug', async () => {
    const hit = await request(httpServer).get(`/api/v1/books?genre=${genreSlug}`).expect(200);
    expect((hit.body as { data: { id: string }[] }).data.some((b) => b.id === bookId)).toBe(true);
    const miss = await request(httpServer).get('/api/v1/books?genre=nope-xyz').expect(200);
    expect((miss.body as { data: unknown[] }).data).toHaveLength(0);
  });

  it('returns guest detail with LOGIN_REQUIRED access state', async () => {
    const res = await request(httpServer).get(`/api/v1/books/${bookId}`).expect(200);
    const data = (res.body as Envelope<{
      accessState: { canRead: boolean; reason: string | null; previewAvailable: boolean };
      readingState: unknown;
      authors: { id: string }[];
    }>).data;
    expect(data.accessState).toMatchObject({ canRead: false, reason: 'LOGIN_REQUIRED', previewAvailable: true });
    expect(data.readingState).toBeNull();
    expect(data.authors.some((a) => a.id === authorId)).toBe(true);
  });

  it('enriches detail when authenticated', async () => {
    const res = await request(httpServer)
      .get(`/api/v1/books/${bookId}`)
      .set('Authorization', BEARER)
      .expect(200);
    expect((res.body as Envelope<{ accessState: { canRead: boolean } }>).data.accessState.canRead).toBe(true);
  });

  it('never leaks a DRAFT book (404)', async () => {
    await request(httpServer).get(`/api/v1/books/${draftBookId}`).expect(404);
  });

  it('reports preview policy and signs preview-access', async () => {
    const preview = await request(httpServer).get(`/api/v1/books/${bookId}/preview`).expect(200);
    expect((preview.body as Envelope<{ enabled: boolean; sampleAvailable: boolean }>).data).toMatchObject({
      enabled: true,
      sampleAvailable: true,
    });

    const access = await request(httpServer).post(`/api/v1/books/${bookId}/preview-access`).expect(200);
    expect((access.body as Envelope<{ url: string }>).data.url).toBe('https://signed.example/x');
  });

  it('404s preview-access for a draft/unpublished book', async () => {
    await request(httpServer).post(`/api/v1/books/${draftBookId}/preview-access`).expect(404);
  });
});
