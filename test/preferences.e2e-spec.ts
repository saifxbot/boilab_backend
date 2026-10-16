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
const ISSUER = `https://e2e-pref/${randomUUID()}`;
const SUBJECT = `e2e-pref-${randomUUID()}`;
const BEARER = 'Bearer e2e-pref-token';
const READER_AUTH = {
  sub: SUBJECT,
  groups: [],
  tokenUse: 'access',
  claims: { iss: ISSUER },
};

interface Envelope<T> {
  data: T;
}

interface PreferencesBody {
  taxonomy: { genreIds: string[]; themeIds: string[]; moodIds: string[] };
  readerSettings: {
    theme: string;
    pagingMode: string;
    fontSize: number;
    revision: number;
  };
  notifications: { categoryCode: string; enabled: boolean }[];
  configuredAt: string | null;
}

describe('Preferences (e2e)', () => {
  let app: INestApplication;
  let httpServer: Server;
  let db: DatabaseService;
  let readerUserId: string;
  let genreId: string;
  let themeId: string;
  let moodId: string;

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

    const reader = await db.query<{ id: string }>(
      `INSERT INTO app_database.users (status) VALUES ('ACTIVE') RETURNING id`,
    );
    readerUserId = reader.rows[0].id;
    await db.query(
      `INSERT INTO app_database.user_auth_identities (user_id, provider, issuer, subject)
       VALUES ($1, 'COGNITO', $2, $3)`,
      [readerUserId, ISSUER, SUBJECT],
    );

    const genre = await db.query<{ id: string }>(
      `INSERT INTO app_database.genres (name, normalized_name, slug) VALUES ('Pref Genre', $1, $1) RETURNING id`,
      [`pref-genre-${SHORT}`],
    );
    genreId = genre.rows[0].id;
    const theme = await db.query<{ id: string }>(
      `INSERT INTO app_database.themes (name, normalized_name, slug) VALUES ('Pref Theme', $1, $1) RETURNING id`,
      [`pref-theme-${SHORT}`],
    );
    themeId = theme.rows[0].id;
    const mood = await db.query<{ id: string }>(
      `INSERT INTO app_database.moods (name, normalized_name, slug) VALUES ('Pref Mood', $1, $1) RETURNING id`,
      [`pref-mood-${SHORT}`],
    );
    moodId = mood.rows[0].id;
  });

  afterAll(async () => {
    if (db && readerUserId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query(
          'DELETE FROM app_database.user_genre_preferences WHERE user_id = $1',
          [readerUserId],
        );
        await client.query(
          'DELETE FROM app_database.user_theme_preferences WHERE user_id = $1',
          [readerUserId],
        );
        await client.query(
          'DELETE FROM app_database.user_mood_preferences WHERE user_id = $1',
          [readerUserId],
        );
        await client.query(
          'DELETE FROM app_database.user_reader_settings WHERE user_id = $1',
          [readerUserId],
        );
        await client.query(
          'DELETE FROM app_database.notification_preferences WHERE user_id = $1',
          [readerUserId],
        );
        await client.query('DELETE FROM app_database.genres WHERE id = $1', [
          genreId,
        ]);
        await client.query('DELETE FROM app_database.themes WHERE id = $1', [
          themeId,
        ]);
        await client.query('DELETE FROM app_database.moods WHERE id = $1', [
          moodId,
        ]);
        await client.query(
          'DELETE FROM app_database.user_auth_identities WHERE user_id = $1',
          [readerUserId],
        );
        await client.query('DELETE FROM app_database.users WHERE id = $1', [
          readerUserId,
        ]);
      });
    }
    await app?.close();
  });

  it('requires authentication', async () => {
    await request(httpServer).get('/api/v1/me/preferences').expect(401);
  });

  it('returns reader-setting defaults for a fresh user', async () => {
    const res = await request(httpServer)
      .get('/api/v1/me/preferences')
      .set('Authorization', BEARER)
      .expect(200);
    const body = (res.body as Envelope<PreferencesBody>).data;
    expect(body.readerSettings.theme).toBe('SYSTEM');
    expect(body.readerSettings.pagingMode).toBe('PAGED');
    expect(body.readerSettings.revision).toBe(0);
    expect(body.taxonomy).toEqual({ genreIds: [], themeIds: [], moodIds: [] });
    expect(body.configuredAt).toBeNull();
  });

  it('rejects an unknown genre id with 422', async () => {
    await request(httpServer)
      .put('/api/v1/me/preferences')
      .set('Authorization', BEARER)
      .send({ genreIds: [randomUUID()] })
      .expect(422);
  });

  it('persists selections, reader settings and notifications', async () => {
    const put = await request(httpServer)
      .put('/api/v1/me/preferences')
      .set('Authorization', BEARER)
      .send({
        genreIds: [genreId],
        themeIds: [themeId],
        moodIds: [moodId],
        readerSettings: { theme: 'DARK', fontSize: 1.25, pagingMode: 'SCROLL' },
        notifications: [{ categoryCode: 'NEW_RELEASES', enabled: false }],
      })
      .expect(200);
    const body = (put.body as Envelope<PreferencesBody>).data;
    expect(body.taxonomy.genreIds).toEqual([genreId]);
    expect(body.readerSettings.theme).toBe('DARK');
    expect(body.readerSettings.fontSize).toBe(1.25);
    expect(body.readerSettings.revision).toBeGreaterThanOrEqual(1);
    expect(body.notifications).toEqual([
      { categoryCode: 'NEW_RELEASES', enabled: false },
    ]);
    expect(body.configuredAt).not.toBeNull();

    // Re-read reflects the persisted state.
    const get = await request(httpServer)
      .get('/api/v1/me/preferences')
      .set('Authorization', BEARER)
      .expect(200);
    const reread = (get.body as Envelope<PreferencesBody>).data;
    expect(reread.taxonomy.themeIds).toEqual([themeId]);
    expect(reread.taxonomy.moodIds).toEqual([moodId]);
    expect(reread.readerSettings.pagingMode).toBe('SCROLL');
  });
});
