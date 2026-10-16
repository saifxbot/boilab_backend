import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import type { UserContextService } from '@app/auth/user-context.service';
import type { DatabaseService } from '@app/database/database.service';
import { PreferencesService } from './preferences.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };
type QueryFn = (text: string, values?: unknown[]) => Promise<QueryResultLike>;

const AUTH = {
  sub: 's',
  groups: [],
  tokenUse: 'access',
  claims: { iss: 'i' },
} as AuthUser;

interface Options {
  readerSettingsRow?: Record<string, unknown> | null;
  genreIds?: string[];
  notifications?: { category_code: string; enabled: boolean }[];
  configuredAt?: Date | null;
  existingTaxonomyCount?: number | null;
}

function makeHarness(options: Options = {}) {
  const calls: { sql: string; values?: unknown[] }[] = [];

  const query: QueryFn = (sql: string, values?: unknown[]) => {
    calls.push({ sql, values });
    const head = sql.trim().slice(0, 6).toUpperCase();

    if (/count\(\*\)::text AS n/.test(sql)) {
      const n =
        options.existingTaxonomyCount ??
        (Array.isArray(values?.[0]) ? (values?.[0] as unknown[]).length : 0);
      return Promise.resolve({ rows: [{ n: String(n) }], rowCount: 1 });
    }
    if (head === 'SELECT' && /user_reader_settings/.test(sql)) {
      const row = options.readerSettingsRow ?? null;
      return Promise.resolve({ rows: row ? [row] : [], rowCount: row ? 1 : 0 });
    }
    if (head === 'SELECT' && /user_genre_preferences/.test(sql)) {
      const rows = (options.genreIds ?? []).map((id) => ({ id }));
      return Promise.resolve({ rows, rowCount: rows.length });
    }
    if (head === 'SELECT' && /(user_theme_preferences|user_mood_preferences)/.test(sql)) {
      return Promise.resolve({ rows: [], rowCount: 0 });
    }
    if (head === 'SELECT' && /notification_preferences/.test(sql)) {
      const rows = options.notifications ?? [];
      return Promise.resolve({ rows, rowCount: rows.length });
    }
    if (head === 'SELECT' && /preferences_configured_at FROM app_database\.users/.test(sql)) {
      return Promise.resolve({
        rows: [{ preferences_configured_at: options.configuredAt ?? null }],
        rowCount: 1,
      });
    }
    // DELETE / INSERT / UPDATE
    return Promise.resolve({ rows: [], rowCount: 0 });
  };

  const database = {
    query: jest.fn(query),
    withTransaction: (op: (c: { query: QueryFn }) => Promise<unknown>) =>
      op({ query: jest.fn(query) }),
  } as unknown as DatabaseService;

  const userContext = {
    resolve: jest.fn().mockResolvedValue({ userId: 'u1' }),
  } as unknown as UserContextService;

  return { service: new PreferencesService(database, userContext), calls };
}

describe('PreferencesService', () => {
  it('returns reader-setting defaults and empty selections for a fresh user', async () => {
    const { service } = makeHarness();
    const result = await service.getPreferences(AUTH);
    expect(result.readerSettings).toMatchObject({
      theme: 'SYSTEM',
      pagingMode: 'PAGED',
      fontSize: 1,
      revision: 0,
    });
    expect(result.taxonomy).toEqual({ genreIds: [], themeIds: [], moodIds: [] });
    expect(result.notifications).toEqual([]);
    expect(result.configuredAt).toBeNull();
  });

  it('projects stored reader settings, selections and notifications', async () => {
    const { service } = makeHarness({
      readerSettingsRow: {
        font_family: 'Serif',
        font_size: '1.20',
        line_height: '1.60',
        margin_horizontal: 24,
        margin_vertical: 20,
        theme: 'DARK',
        paging_mode: 'SCROLL',
        revision: 3,
      },
      genreIds: ['g1', 'g2'],
      notifications: [{ category_code: 'NEW_RELEASES', enabled: true }],
      configuredAt: new Date('2026-02-01T00:00:00Z'),
    });
    const result = await service.getPreferences(AUTH);
    expect(result.readerSettings).toMatchObject({
      fontFamily: 'Serif',
      fontSize: 1.2,
      lineHeight: 1.6,
      theme: 'DARK',
      pagingMode: 'SCROLL',
      revision: 3,
    });
    expect(result.taxonomy.genreIds).toEqual(['g1', 'g2']);
    expect(result.notifications).toEqual([
      { categoryCode: 'NEW_RELEASES', enabled: true },
    ]);
    expect(result.configuredAt).toBe('2026-02-01T00:00:00.000Z');
  });

  it('replaces taxonomy, upserts settings/notifications and marks configured', async () => {
    const { service, calls } = makeHarness({ genreIds: ['g1'] });
    await service.updatePreferences(AUTH, {
      genreIds: ['g1', 'g1'],
      readerSettings: { theme: 'SEPIA' },
      notifications: [{ categoryCode: 'DIGEST', enabled: false }],
    });
    const sql = calls.map((c) => c.sql).join('\n');
    expect(sql).toMatch(/DELETE FROM app_database\.user_genre_preferences/);
    expect(sql).toMatch(/INSERT INTO app_database\.user_genre_preferences/);
    expect(sql).toMatch(/INSERT INTO app_database\.user_reader_settings/);
    expect(sql).toMatch(/INSERT INTO app_database\.notification_preferences/);
    expect(sql).toMatch(/preferences_configured_at = now\(\)/);
    // de-duplicated id list passed to the count + insert
    const insert = calls.find((c) =>
      /INSERT INTO app_database\.user_genre_preferences/.test(c.sql),
    );
    expect(insert?.values?.[1]).toEqual(['g1']);
  });

  it('rejects unknown taxonomy ids with 422', async () => {
    const { service } = makeHarness({ existingTaxonomyCount: 1 });
    await expect(
      service.updatePreferences(AUTH, { genreIds: ['g1', 'missing'] }),
    ).rejects.toMatchObject({ code: ErrorCodes.ValidationFailed });
  });

  it('does not touch preferences_configured_at when only settings change', async () => {
    const { service, calls } = makeHarness();
    await service.updatePreferences(AUTH, { readerSettings: { fontSize: 1.1 } });
    const sql = calls.map((c) => c.sql).join('\n');
    expect(sql).not.toMatch(/preferences_configured_at = now\(\)/);
  });
});
