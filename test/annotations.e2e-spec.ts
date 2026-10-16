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
const ISSUER = `https://e2e-ann/${randomUUID()}`;
const SUBJECT = `e2e-ann-${randomUUID()}`;
const BEARER = 'Bearer e2e-ann-token';
const READER_AUTH = {
  sub: SUBJECT,
  groups: [],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

describe('Annotations (e2e)', () => {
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
      [`e2e-an-${SHORT}`],
    );
    languageId = lang.rows[0].id;

    const insertBook = async (slug: string, status: string): Promise<string> => {
      const r = await db.query<{ id: string }>(
        `
          INSERT INTO app_database.books
            (slug, title, title_normalized, description, source_language_id,
             reading_language_id, search_text_normalized, status, published_at,
             created_by_staff_id, updated_by_staff_id)
          VALUES ($1, 'Ann Book', 'ann book', 'A book.', $2, $2, 'ann book',
                  $3, $4::timestamptz, $5, $5)
          RETURNING id
        `,
        [slug, languageId, status, status === 'PUBLISHED' ? new Date().toISOString() : null, staffProfileId],
      );
      return r.rows[0].id;
    };
    bookId = await insertBook(`ann-book-${SHORT}`, 'PUBLISHED');
    draftBookId = await insertBook(`ann-draft-${SHORT}`, 'DRAFT');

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
        await client.query('DELETE FROM app_database.bookmarks WHERE user_id = $1', [readerUserId]);
        await client.query('DELETE FROM app_database.highlights WHERE user_id = $1', [readerUserId]);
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

  const bookmarkUrl = () => `/api/v1/me/books/${bookId}/bookmarks`;
  const highlightUrl = () => `/api/v1/me/books/${bookId}/highlights`;

  it('requires authentication', async () => {
    await request(httpServer).get(bookmarkUrl()).expect(401);
  });

  it('creates, dedups, lists, updates and deletes a bookmark', async () => {
    const create = await request(httpServer)
      .post(bookmarkUrl())
      .set('Authorization', BEARER)
      .send({ locator: { href: 'ch1.xhtml', position: 10 }, label: 'Start' })
      .expect(201);
    const bm = (create.body as Envelope<{ id: string; bookVersionId: string; revision: number }>).data;
    expect(bm.bookVersionId).toBe(versionId);

    // Same locator -> returns the existing bookmark, not a duplicate.
    const dup = await request(httpServer)
      .post(bookmarkUrl())
      .set('Authorization', BEARER)
      .send({ locator: { position: 10, href: 'ch1.xhtml' } })
      .expect(201);
    expect((dup.body as Envelope<{ id: string }>).data.id).toBe(bm.id);

    const list = await request(httpServer)
      .get(bookmarkUrl())
      .set('Authorization', BEARER)
      .expect(200);
    expect((list.body as Envelope<{ page: { total: number } }>).data.page.total).toBe(1);

    const patch = await request(httpServer)
      .patch(`/api/v1/me/bookmarks/${bm.id}`)
      .set('Authorization', BEARER)
      .set('If-Match', `"${bm.revision}"`)
      .send({ label: 'Renamed' })
      .expect(200);
    expect((patch.body as Envelope<{ label: string }>).data.label).toBe('Renamed');

    await request(httpServer)
      .delete(`/api/v1/me/bookmarks/${bm.id}`)
      .set('Authorization', BEARER)
      .expect(204);

    const afterDelete = await request(httpServer)
      .get(bookmarkUrl())
      .set('Authorization', BEARER)
      .expect(200);
    expect((afterDelete.body as Envelope<{ page: { total: number } }>).data.page.total).toBe(0);
  });

  it('rejects a stale If-Match on bookmark update (412)', async () => {
    const create = await request(httpServer)
      .post(bookmarkUrl())
      .set('Authorization', BEARER)
      .send({ locator: { href: 'ch2.xhtml' } })
      .expect(201);
    const id = (create.body as Envelope<{ id: string }>).data.id;
    await request(httpServer)
      .patch(`/api/v1/me/bookmarks/${id}`)
      .set('Authorization', BEARER)
      .set('If-Match', '"999"')
      .send({ label: 'x' })
      .expect(412);
  });

  it('creates a highlight with selected text', async () => {
    const res = await request(httpServer)
      .post(highlightUrl())
      .set('Authorization', BEARER)
      .send({ locator: { href: 'ch1.xhtml', range: [1, 20] }, selectedText: 'a sentence', style: 'yellow' })
      .expect(201);
    const hl = (res.body as Envelope<{ selectedText: string; style: string }>).data;
    expect(hl.selectedText).toBe('a sentence');
    expect(hl.style).toBe('yellow');
  });

  it('404s creating a bookmark on a draft book', async () => {
    await request(httpServer)
      .post(`/api/v1/me/books/${draftBookId}/bookmarks`)
      .set('Authorization', BEARER)
      .send({ locator: { href: 'x' } })
      .expect(404);
  });
});
