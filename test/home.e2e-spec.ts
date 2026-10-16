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
const ISSUER = `https://e2e-home/${randomUUID()}`;
const SUBJECT = `e2e-home-${randomUUID()}`;
const BEARER = 'Bearer e2e-home-token';
const READER_AUTH = {
  sub: SUBJECT,
  groups: [],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

describe('Home (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let staffProfileId: string;
  let staffUserId: string;
  let readerUserId: string;
  let languageId: string;
  let authorId: string;
  let genreId: string;
  let bookId: string;
  let versionId: string;
  let sectionId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CognitoTokenVerifierService)
      .useValue({ verify: () => Promise.resolve(READER_AUTH) })
      .overrideProvider(StorageService)
      .useValue({
        createProtectedContentUrl: () =>
          Promise.resolve({ url: 'https://signed.example/x', expiresAt: 'z', delivery: 's3' }),
      })
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1', { exclude: ['health/live', 'health/ready', 'metrics'] });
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
      [`e2e-h-${SHORT}`],
    );
    languageId = lang.rows[0].id;

    const author = await db.query<{ id: string }>(
      `INSERT INTO app_database.authors (name, normalized_name, slug) VALUES ('Home Author', 'home author', $1) RETURNING id`,
      [`home-author-${SHORT}`],
    );
    authorId = author.rows[0].id;

    const genre = await db.query<{ id: string }>(
      `INSERT INTO app_database.genres (name, normalized_name, slug) VALUES ('Home Genre', $1, $1) RETURNING id`,
      [`home-genre-${SHORT}`],
    );
    genreId = genre.rows[0].id;

    const book = await db.query<{ id: string }>(
      `
        INSERT INTO app_database.books
          (slug, title, title_normalized, description, source_language_id,
           reading_language_id, search_text_normalized, status, published_at,
           created_by_staff_id, updated_by_staff_id)
        VALUES ($1, 'Home Book', 'home book', 'x', $2, $2, 'home book',
                'PUBLISHED', now(), $3, $3)
        RETURNING id
      `,
      [`home-book-${SHORT}`, languageId, staffProfileId],
    );
    bookId = book.rows[0].id;
    await db.query(
      `INSERT INTO app_database.book_authors (book_id, author_id, role, display_order) VALUES ($1, $2, 'AUTHOR', 0)`,
      [bookId, authorId],
    );
    await db.query(
      `INSERT INTO app_database.book_files
         (book_id, role, status, is_primary, s3_bucket, s3_key, file_name, content_type, size_bytes, checksum_sha256)
       VALUES ($1, 'COVER', 'ACTIVE', true, 'b', $2, 'c.jpg', 'image/jpeg', 100, $3)`,
      [bookId, `covers/${SHORT}.jpg`, '0'.repeat(64)],
    );

    const version = await db.query<{ id: string }>(
      `INSERT INTO app_database.book_versions (book_id, version_label) VALUES ($1, 'v1') RETURNING id`,
      [bookId],
    );
    versionId = version.rows[0].id;
    await db.query(
      `INSERT INTO app_database.reading_progress
         (user_id, book_id, book_version_id, locator, percentage, client_updated_at)
       VALUES ($1, $2, $3, '{"cfi":"/6/4"}'::jsonb, 40.00, now())`,
      [readerUserId, bookId, versionId],
    );

    const section = await db.query<{ id: string }>(
      `INSERT INTO app_database.home_sections (key, title, type, status) VALUES ($1, 'Featured', 'CUSTOM', 'ACTIVE') RETURNING id`,
      [`home-sec-${SHORT}`],
    );
    sectionId = section.rows[0].id;
    await db.query(
      `INSERT INTO app_database.home_section_books (home_section_id, book_id, display_order) VALUES ($1, $2, 0)`,
      [sectionId, bookId],
    );
  });

  afterAll(async () => {
    if (db && bookId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query('DELETE FROM app_database.home_section_books WHERE home_section_id = $1', [sectionId]);
        await client.query('DELETE FROM app_database.home_sections WHERE id = $1', [sectionId]);
        await client.query('DELETE FROM app_database.reading_progress WHERE book_id = $1', [bookId]);
        await client.query('DELETE FROM app_database.book_versions WHERE book_id = $1', [bookId]);
        await client.query('DELETE FROM app_database.book_files WHERE book_id = $1', [bookId]);
        await client.query('DELETE FROM app_database.book_authors WHERE book_id = $1', [bookId]);
        await client.query('DELETE FROM app_database.books WHERE id = $1', [bookId]);
        await client.query('DELETE FROM app_database.genres WHERE id = $1', [genreId]);
        await client.query('DELETE FROM app_database.authors WHERE id = $1', [authorId]);
        await client.query('DELETE FROM app_database.languages WHERE id = $1', [languageId]);
        await client.query('DELETE FROM app_database.staff_profiles WHERE id = $1', [staffProfileId]);
        await client.query('DELETE FROM app_database.user_auth_identities WHERE user_id = $1', [readerUserId]);
        await client.query('DELETE FROM app_database.users WHERE id = ANY($1::uuid[])', [[staffUserId, readerUserId]]);
      });
    }
    await app?.close();
  });

  it('returns the guest home feed (no continue-reading)', async () => {
    const res = await request(httpServer).get('/api/v1/home').expect(200);
    const data = (res.body as Envelope<{
      sections: { key: string; books: { id: string }[] }[];
      newReleases: { id: string }[];
      genres: { id: string }[];
      continueReading: unknown;
    }>).data;

    const section = data.sections.find((s) => s.key === `home-sec-${SHORT}`);
    expect(section?.books.some((b) => b.id === bookId)).toBe(true);
    expect(data.newReleases.some((b) => b.id === bookId)).toBe(true);
    expect(data.genres.some((g) => g.id === genreId)).toBe(true);
    expect(data.continueReading).toBeNull();
  });

  it('adds continue-reading when authenticated', async () => {
    const res = await request(httpServer)
      .get('/api/v1/home')
      .set('Authorization', BEARER)
      .expect(200);
    const cr = (res.body as Envelope<{
      continueReading: { book: { id: string }; progressPercentage: number }[] | null;
    }>).data.continueReading;
    expect(cr).not.toBeNull();
    expect(cr?.some((i) => i.book.id === bookId && i.progressPercentage === 40)).toBe(true);
  });
});
