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
const ISSUER = `https://e2e-acc/${randomUUID()}`;
const SUBJECT = `e2e-acc-${randomUUID()}`;
const BEARER = 'Bearer e2e-acc-token';
const READER_AUTH = {
  sub: SUBJECT,
  groups: [],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};
const CHECKSUM = '0'.repeat(64);

interface Envelope<T> {
  data: T;
}

describe('Reader Access (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let staffUserId: string;
  let staffProfileId: string;
  let readerUserId: string;
  let languageId: string;
  let publishedBookId: string;
  let draftBookId: string;
  let versionId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CognitoTokenVerifierService)
      .useValue({ verify: () => Promise.resolve(READER_AUTH) })
      .overrideProvider(StorageService)
      .useValue({
        createProtectedContentUrl: () =>
          Promise.resolve({
            url: 'https://signed.example/epub',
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
      [`e2e-a-${SHORT}`],
    );
    languageId = lang.rows[0].id;

    const insertBook = async (slug: string, status: string): Promise<string> => {
      const r = await db.query<{ id: string }>(
        `
          INSERT INTO app_database.books
            (slug, title, title_normalized, description, source_language_id,
             reading_language_id, search_text_normalized, status, published_at,
             created_by_staff_id, updated_by_staff_id)
          VALUES ($1, 'Acc Book', 'acc book', 'A book.', $2, $2, 'acc book',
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
    publishedBookId = await insertBook(`acc-book-${SHORT}`, 'PUBLISHED');
    draftBookId = await insertBook(`acc-draft-${SHORT}`, 'DRAFT');

    const version = await db.query<{ id: string }>(
      `
        INSERT INTO app_database.book_versions
          (book_id, version_label, status, format, validation_state, activated_at,
           created_by_staff_id)
        VALUES ($1, '1.0', 'ACTIVE', 'EPUB3', 'CLEAN', now(), $2)
        RETURNING id
      `,
      [publishedBookId, staffProfileId],
    );
    versionId = version.rows[0].id;
    await db.query(
      `UPDATE app_database.books SET current_version_id = $1 WHERE id = $2`,
      [versionId, publishedBookId],
    );
    await db.query(
      `
        INSERT INTO app_database.book_files
          (book_id, book_version_id, role, status, is_primary, s3_bucket, s3_key,
           file_name, content_type, size_bytes, checksum_sha256)
        VALUES ($1, $2, 'EPUB', 'ACTIVE', true, 'b', $3, 'book.epub',
                'application/epub+zip', 1000, $4)
      `,
      [publishedBookId, versionId, `epubs/${SHORT}.epub`, CHECKSUM],
    );
  });

  afterAll(async () => {
    if (db && publishedBookId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query(
          'DELETE FROM app_database.reading_progress WHERE book_id = ANY($1::uuid[])',
          [[publishedBookId, draftBookId]],
        );
        await client.query(
          'DELETE FROM app_database.book_files WHERE book_id = ANY($1::uuid[])',
          [[publishedBookId, draftBookId]],
        );
        await client.query(
          'UPDATE app_database.books SET current_version_id = NULL WHERE id = ANY($1::uuid[])',
          [[publishedBookId, draftBookId]],
        );
        await client.query(
          'DELETE FROM app_database.book_versions WHERE book_id = ANY($1::uuid[])',
          [[publishedBookId, draftBookId]],
        );
        await client.query(
          'DELETE FROM app_database.books WHERE id = ANY($1::uuid[])',
          [[publishedBookId, draftBookId]],
        );
        await client.query('DELETE FROM app_database.languages WHERE id = $1', [
          languageId,
        ]);
        await client.query(
          'DELETE FROM app_database.user_auth_identities WHERE user_id = $1',
          [readerUserId],
        );
        await client.query('DELETE FROM app_database.staff_profiles WHERE id = $1', [
          staffProfileId,
        ]);
        await client.query(
          'DELETE FROM app_database.users WHERE id = ANY($1::uuid[])',
          [[readerUserId, staffUserId]],
        );
      });
    }
    await app?.close();
  });

  it('requires authentication', async () => {
    await request(httpServer)
      .post(`/api/v1/books/${publishedBookId}/access`)
      .send({})
      .expect(401);
  });

  it('grants a signed EPUB URL for a published book', async () => {
    const res = await request(httpServer)
      .post(`/api/v1/books/${publishedBookId}/access`)
      .set('Authorization', BEARER)
      .send({ deviceId: 'dev-1', clientVersion: '1.0.0' })
      .expect(200);
    const body = (
      res.body as Envelope<{
        bookId: string;
        bookVersion: string;
        format: string;
        url: string;
        resumeLocator: unknown;
      }>
    ).data;
    expect(body.bookId).toBe(publishedBookId);
    expect(body.bookVersion).toBe('1.0');
    expect(body.format).toBe('EPUB3');
    expect(body.url).toBe('https://signed.example/epub');
    expect(body.resumeLocator).toBeNull();
  });

  it('404s access for a draft book without leaking it', async () => {
    await request(httpServer)
      .post(`/api/v1/books/${draftBookId}/access`)
      .set('Authorization', BEARER)
      .send({})
      .expect(404);
  });

  it('reports access-status for a published book', async () => {
    const res = await request(httpServer)
      .get(`/api/v1/books/${publishedBookId}/access-status`)
      .set('Authorization', BEARER)
      .expect(200);
    expect((res.body as Envelope<{ canRead: boolean; currentVersion: string }>).data).toEqual({
      canRead: true,
      reason: null,
      currentVersion: '1.0',
    });
  });

  it('access-status is false for a draft book', async () => {
    const res = await request(httpServer)
      .get(`/api/v1/books/${draftBookId}/access-status`)
      .set('Authorization', BEARER)
      .expect(200);
    expect((res.body as Envelope<{ canRead: boolean }>).data.canRead).toBe(false);
  });
});
