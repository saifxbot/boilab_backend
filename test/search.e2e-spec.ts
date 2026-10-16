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
const TOKEN = `qwertzephyr${SHORT}`;

interface Envelope<T> {
  data: T;
}

describe('Search (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let staffUserId: string;
  let staffProfileId: string;
  let languageId: string;
  let bookId: string;
  let authorId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CognitoTokenVerifierService)
      .useValue({ verify: () => Promise.resolve({ sub: 'x', groups: [], tokenUse: 'access', claims: { iss: 'i' } }) })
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

    const lang = await db.query<{ id: string }>(
      `INSERT INTO app_database.languages (code, name) VALUES ($1, 'E2E Lang') RETURNING id`,
      [`e2e-s-${SHORT}`],
    );
    languageId = lang.rows[0].id;

    const author = await db.query<{ id: string }>(
      `
        INSERT INTO app_database.authors (name, normalized_name, slug, is_active, search_text_normalized)
        VALUES ('Zephyr Author', $1, $2, true, $3)
        RETURNING id
      `,
      [`zephyr author ${SHORT}`, `zephyr-author-${SHORT}`, `${TOKEN} author`],
    );
    authorId = author.rows[0].id;

    const book = await db.query<{ id: string }>(
      `
        INSERT INTO app_database.books
          (slug, title, title_normalized, description, source_language_id,
           reading_language_id, search_text_normalized, status, published_at,
           created_by_staff_id, updated_by_staff_id)
        VALUES ($1, 'Zephyr Chronicles', $2, 'A book.', $3, $3, $5,
                'PUBLISHED', now(), $4, $4)
        RETURNING id
      `,
      [`search-book-${SHORT}`, `${TOKEN} chronicles`, languageId, staffProfileId, `${TOKEN} chronicles`],
    );
    bookId = book.rows[0].id;
    await db.query(
      `INSERT INTO app_database.book_authors (book_id, author_id, role, display_order) VALUES ($1, $2, 'AUTHOR', 0)`,
      [bookId, authorId],
    );
  });

  afterAll(async () => {
    if (db && bookId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query('DELETE FROM app_database.book_authors WHERE book_id = $1', [bookId]);
        await client.query('DELETE FROM app_database.books WHERE id = $1', [bookId]);
        await client.query('DELETE FROM app_database.authors WHERE id = $1', [authorId]);
        await client.query('DELETE FROM app_database.languages WHERE id = $1', [languageId]);
        await client.query('DELETE FROM app_database.staff_profiles WHERE id = $1', [staffProfileId]);
        await client.query('DELETE FROM app_database.users WHERE id = $1', [staffUserId]);
      });
    }
    await app?.close();
  });

  it('rejects a too-short query (422)', async () => {
    await request(httpServer).get('/api/v1/search?q=a').expect(422);
  });

  it('finds a published book by token (type=books)', async () => {
    const res = await request(httpServer)
      .get(`/api/v1/search?q=${TOKEN}&type=books`)
      .expect(200);
    const data = (res.body as Envelope<{ books: { id: string }[]; page: { total: number } }>).data;
    expect(data.books.some((b) => b.id === bookId)).toBe(true);
    expect(data.page?.total).toBeGreaterThanOrEqual(1);
  });

  it('finds an author by token (type=authors)', async () => {
    const res = await request(httpServer)
      .get(`/api/v1/search?q=${TOKEN}&type=authors`)
      .expect(200);
    const data = (res.body as Envelope<{ authors: { id: string }[] }>).data;
    expect(data.authors.some((a) => a.id === authorId)).toBe(true);
  });

  it('searches all types (no page envelope)', async () => {
    const res = await request(httpServer)
      .get(`/api/v1/search?q=${TOKEN}`)
      .expect(200);
    const data = (res.body as Envelope<{ books: unknown[]; authors: unknown[]; page: unknown }>).data;
    expect(data.books.length).toBeGreaterThanOrEqual(1);
    expect(data.authors.length).toBeGreaterThanOrEqual(1);
    expect(data.page).toBeNull();
  });

  it('returns empty for a non-matching query', async () => {
    const res = await request(httpServer)
      .get(`/api/v1/search?q=zzzznonexistent${SHORT}&type=books`)
      .expect(200);
    expect((res.body as Envelope<{ books: unknown[] }>).data.books).toEqual([]);
  });
});
