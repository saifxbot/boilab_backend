import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import type { UserContextService } from '@app/auth/user-context.service';
import type { DatabaseService } from '@app/database/database.service';
import type { BookCardService } from './book-card.service';
import { ReadingProgressService } from './reading-progress.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };

const AUTH = {
  sub: 's',
  groups: [],
  tokenUse: 'access',
  claims: { iss: 'i' },
} as AuthUser;

function progressRow(overrides: Record<string, unknown> = {}) {
  return {
    book_id: 'b1',
    locator: { href: 'ch1.xhtml' },
    percentage: '42.00',
    version_label: '1.0',
    chapter_toc_id: null,
    locator_stale: false,
    last_read_at: new Date('2026-01-03T00:00:00Z'),
    completed_at: null,
    updated_at: new Date('2026-01-03T00:00:00Z'),
    ...overrides,
  };
}

interface Options {
  published?: boolean;
  versionExists?: boolean;
  existingRow?: Record<string, unknown> | null;
  storedClientUpdatedAt?: string | null;
}

function makeHarness(options: Options = {}) {
  const calls: string[] = [];
  let written = false;

  const query = (sql: string): Promise<QueryResultLike> => {
    calls.push(sql);
    if (/INSERT INTO app_database\.reading_progress/.test(sql)) {
      written = true;
      return Promise.resolve({ rows: [], rowCount: 1 });
    }
    if (/SELECT 1 FROM app_database\.books/.test(sql)) {
      const ok = options.published !== false;
      return Promise.resolve({ rows: ok ? [{}] : [], rowCount: ok ? 1 : 0 });
    }
    if (/FROM app_database\.book_versions WHERE book_id/.test(sql)) {
      const ok = options.versionExists !== false;
      return Promise.resolve({ rows: ok ? [{ id: 'v1' }] : [], rowCount: ok ? 1 : 0 });
    }
    if (/SELECT client_updated_at FROM app_database\.reading_progress/.test(sql)) {
      const ts = options.storedClientUpdatedAt;
      return Promise.resolve({
        rows: ts ? [{ client_updated_at: new Date(ts) }] : [],
        rowCount: ts ? 1 : 0,
      });
    }
    if (/FROM app_database\.reading_progress rp/.test(sql)) {
      // findRow: before write use existingRow; after write return a fresh row.
      const row = written
        ? progressRow()
        : options.existingRow === undefined
          ? null
          : options.existingRow;
      return Promise.resolve({ rows: row ? [row] : [], rowCount: row ? 1 : 0 });
    }
    return Promise.resolve({ rows: [], rowCount: 0 });
  };

  const database = {
    query: jest.fn(query),
    withTransaction: (op: (c: { query: typeof query }) => Promise<unknown>) =>
      op({ query }),
  } as unknown as DatabaseService;
  const userContext = {
    resolve: jest.fn().mockResolvedValue({ userId: 'u1' }),
  } as unknown as UserContextService;
  const cards = {
    projectMany: jest.fn().mockResolvedValue(new Map()),
  } as unknown as BookCardService;

  return {
    service: new ReadingProgressService(database, userContext, cards),
    calls,
  };
}

const BODY = {
  locator: { href: 'ch1.xhtml' },
  percentage: 42,
  bookVersion: '1.0',
  clientUpdatedAt: '2026-01-05T00:00:00Z',
};

describe('ReadingProgressService', () => {
  it('upserts progress and tracks library activity', async () => {
    const { service, calls } = makeHarness();
    const dto = await service.upsert(AUTH, 'b1', BODY);
    expect(dto.bookId).toBe('b1');
    expect(dto.percentage).toBe(42);
    const sql = calls.join('\n');
    expect(sql).toMatch(/INSERT INTO app_database\.reading_progress/);
    expect(sql).toMatch(/INSERT INTO app_database\.user_library/);
  });

  it('404s when the book is not published', async () => {
    const { service } = makeHarness({ published: false });
    await expect(service.upsert(AUTH, 'b1', BODY)).rejects.toMatchObject({
      code: ErrorCodes.NotFound,
    });
  });

  it('422s for an unknown book version', async () => {
    const { service } = makeHarness({ versionExists: false });
    await expect(service.upsert(AUTH, 'b1', BODY)).rejects.toMatchObject({
      code: ErrorCodes.ValidationFailed,
    });
  });

  it('ignores a stale client update (keeps the newer stored row)', async () => {
    const { service, calls } = makeHarness({
      existingRow: progressRow({ percentage: '80.00' }),
      storedClientUpdatedAt: '2026-01-10T00:00:00Z',
    });
    const dto = await service.upsert(AUTH, 'b1', BODY);
    expect(dto.percentage).toBe(80);
    expect(calls.join('\n')).not.toMatch(/INSERT INTO app_database\.reading_progress/);
  });

  it('get 404s when there is no progress', async () => {
    const { service } = makeHarness({ existingRow: null });
    await expect(service.get(AUTH, 'b1')).rejects.toMatchObject({
      code: ErrorCodes.NotFound,
    });
  });
});
