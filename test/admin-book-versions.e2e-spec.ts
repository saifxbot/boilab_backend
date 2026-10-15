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
import { StorageService } from '@app/storage/storage.service';
import { AppModule } from '../apps/api/src/app.module';

process.env.REDIS_URL = '';

const SHORT = randomUUID().slice(0, 8);
const ISSUER = `https://e2e-ver/${randomUUID()}`;
const SUBJECT = `e2e-ver-${randomUUID()}`;
const BEARER = 'Bearer e2e-ver-token';
const FAKE_STAFF_AUTH = {
  sub: SUBJECT,
  groups: ['EDITOR'],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

describe('Admin Book Versions/Assets/Validation (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let userId: string;
  let staffProfileId: string;
  let languageId: string;
  let bookId: string;
  let uploadId: string;
  let versionId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CognitoTokenVerifierService)
      .useValue({ verify: () => Promise.resolve(FAKE_STAFF_AUTH) })
      .overrideProvider(StorageService)
      .useValue({
        privateBucket: 'test-bucket',
        createProtectedContentUrl: () =>
          Promise.resolve({
            url: 'https://s3.example/signed-epub',
            expiresAt: new Date(Date.now() + 300_000).toISOString(),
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

    const user = await db.query<{ id: string }>(
      `INSERT INTO app_database.users (status) VALUES ('ACTIVE') RETURNING id`,
    );
    userId = user.rows[0].id;
    await db.query(
      `INSERT INTO app_database.user_auth_identities (user_id, provider, issuer, subject)
       VALUES ($1, 'COGNITO', $2, $3)`,
      [userId, ISSUER, SUBJECT],
    );
    const staff = await db.query<{ id: string }>(
      `INSERT INTO app_database.staff_profiles (user_id, status) VALUES ($1, 'ACTIVE') RETURNING id`,
      [userId],
    );
    staffProfileId = staff.rows[0].id;

    const lang = await db.query<{ id: string }>(
      `INSERT INTO app_database.languages (code, name) VALUES ($1, 'E2E Lang') RETURNING id`,
      [`ev-${SHORT}`],
    );
    languageId = lang.rows[0].id;

    const book = await db.query<{ id: string }>(
      `INSERT INTO app_database.books
         (slug, title, title_normalized, description, source_language_id, reading_language_id, created_by_staff_id)
       VALUES ($1, 'E2E Book', 'e2e book', 'desc', $2, $2, $3) RETURNING id`,
      [`e2e-book-${SHORT}`, languageId, staffProfileId],
    );
    bookId = book.rows[0].id;

    const upload = await db.query<{ id: string }>(
      `INSERT INTO app_database.uploads
         (created_by_staff_id, type, file_name, content_type, size_bytes, checksum_sha256, s3_bucket, s3_key, status)
       VALUES ($1, 'EPUB', 'book.epub', 'application/epub+zip', 1000, $2, 'test-bucket', $3, 'CLEAN') RETURNING id`,
      [staffProfileId, 'a'.repeat(64), `quarantine/epub/${SHORT}/book.epub`],
    );
    uploadId = upload.rows[0].id;
  });

  afterAll(async () => {
    if (db && staffProfileId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query(
          'DELETE FROM app_database.book_files WHERE book_id = $1',
          [bookId],
        );
        await client.query(
          'DELETE FROM app_database.processing_jobs WHERE requested_by_staff_id = $1',
          [staffProfileId],
        );
        await client.query(
          'DELETE FROM app_database.book_versions WHERE book_id = $1',
          [bookId],
        );
        await client.query('DELETE FROM app_database.books WHERE id = $1', [
          bookId,
        ]);
        await client.query('DELETE FROM app_database.uploads WHERE id = $1', [
          uploadId,
        ]);
        await client.query(
          'DELETE FROM app_database.audit_logs WHERE actor_staff_profile_id = $1',
          [staffProfileId],
        );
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
          [userId],
        );
        await client.query('DELETE FROM app_database.users WHERE id = $1', [
          userId,
        ]);
      });
    }
    await app?.close();
  });

  it('creates a DRAFT version from a source upload', async () => {
    const response = await request(httpServer)
      .post(`/api/v1/admin/books/${bookId}/versions`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ versionLabel: '1.0', sourceUploadId: uploadId })
      .expect(201);

    const body = response.body as Envelope<{
      id: string;
      status: string;
      validationState: string;
    }>;
    expect(body.data.status).toBe('DRAFT');
    expect(body.data.validationState).toBe('PENDING');
    versionId = body.data.id;
  });

  it('rejects a duplicate version label with 409', async () => {
    await request(httpServer)
      .post(`/api/v1/admin/books/${bookId}/versions`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ versionLabel: '1.0', sourceUploadId: uploadId })
      .expect(409);
  });

  it('gets the version detail', async () => {
    const response = await request(httpServer)
      .get(`/api/v1/admin/books/${bookId}/versions/${versionId}`)
      .set('Authorization', BEARER)
      .expect(200);
    const body = response.body as Envelope<{
      versionLabel: string;
      validationResults: unknown[];
    }>;
    expect(body.data.versionLabel).toBe('1.0');
    expect(body.data.validationResults).toEqual([]);
  });

  it('queues a validation run, and dedupes a second request (409)', async () => {
    const first = await request(httpServer)
      .post(`/api/v1/admin/books/${bookId}/validation-runs`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ versionId })
      .expect(202);
    const jobId = (first.body as Envelope<{ jobId: string }>).data.jobId;
    expect(jobId).toMatch(/[0-9a-f-]{36}/);

    await request(httpServer)
      .post(`/api/v1/admin/books/${bookId}/validation-runs`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ versionId })
      .expect(409);

    const detail = await request(httpServer)
      .get(`/api/v1/admin/books/${bookId}/validation-runs/${jobId}`)
      .set('Authorization', BEARER)
      .expect(200);
    expect(
      (detail.body as Envelope<{ status: string }>).data.status,
    ).toBe('QUEUED');
  });

  it('rejects validation for a version without a source upload (422)', async () => {
    const created = await request(httpServer)
      .post(`/api/v1/admin/books/${bookId}/versions`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ versionLabel: '2.0' })
      .expect(201);
    const noSourceVersionId = (
      created.body as Envelope<{ id: string }>
    ).data.id;

    await request(httpServer)
      .post(`/api/v1/admin/books/${bookId}/validation-runs`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ versionId: noSourceVersionId })
      .expect(422);
  });

  it('attaches a CLEAN upload as the primary EPUB asset', async () => {
    const response = await request(httpServer)
      .post(`/api/v1/admin/books/${bookId}/assets`)
      .set('Authorization', BEARER)
      .set('Idempotency-Key', randomUUID())
      .send({ uploadId, role: 'EPUB' })
      .expect(201);
    const body = response.body as Envelope<{
      assetId: string;
      isPrimary: boolean;
    }>;
    expect(body.data.isPrimary).toBe(true);
  });

  it('returns a signed preview URL for the attached EPUB', async () => {
    const response = await request(httpServer)
      .get(`/api/v1/admin/books/${bookId}/preview`)
      .set('Authorization', BEARER)
      .expect(200);
    const body = response.body as Envelope<{
      url: string;
      bookFileId: string;
      delivery: string;
    }>;
    expect(body.data.url).toContain('http');
    expect(body.data.delivery).toBe('s3');
  });
});
