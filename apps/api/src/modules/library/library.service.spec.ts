import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import type { UserContextService } from '@app/auth/user-context.service';
import type { DatabaseService } from '@app/database/database.service';
import type { BookCardService} from './book-card.service';
import { type BookCardDto } from './book-card.service';
import { LibraryService } from './library.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };

const AUTH = {
  sub: 's',
  groups: [],
  tokenUse: 'access',
  claims: { iss: 'i' },
} as AuthUser;

const CARD: BookCardDto = {
  id: 'b1',
  slug: 'the-book',
  title: 'The Book',
  subtitle: null,
  coverUrl: 'https://signed/x',
  readingLanguageId: 'l1',
  authors: [],
};

const LIB_ROW = {
  book_id: 'b1',
  status: 'READING',
  saved_at: new Date('2026-01-01T00:00:00Z'),
  started_at: new Date('2026-01-02T00:00:00Z'),
  finished_at: null,
  last_opened_at: new Date('2026-01-03T00:00:00Z'),
  percentage: '42.00',
  last_read_at: new Date('2026-01-03T00:00:00Z'),
};

function makeHarness(opts: { published?: boolean } = {}) {
  const calls: string[] = [];
  const query = (sql: string): Promise<QueryResultLike> => {
    calls.push(sql);
    if (/count\(\*\)::text AS total/.test(sql)) {
      return Promise.resolve({ rows: [{ total: '1' }], rowCount: 1 });
    }
    if (/GROUP BY status/.test(sql)) {
      return Promise.resolve({
        rows: [
          { status: 'READING', count: '2' },
          { status: 'SAVED', count: '1' },
        ],
        rowCount: 2,
      });
    }
    if (/SELECT 1 FROM app_database\.books/.test(sql)) {
      const ok = opts.published !== false;
      return Promise.resolve({ rows: ok ? [{}] : [], rowCount: ok ? 1 : 0 });
    }
    if (/FROM app_database\.user_library ul/.test(sql)) {
      return Promise.resolve({ rows: [LIB_ROW], rowCount: 1 });
    }
    return Promise.resolve({ rows: [], rowCount: 0 });
  };

  const database = { query: jest.fn(query) } as unknown as DatabaseService;
  const userContext = {
    resolve: jest.fn().mockResolvedValue({ userId: 'u1' }),
  } as unknown as UserContextService;
  const cards = {
    projectMany: jest.fn().mockResolvedValue(new Map([['b1', CARD]])),
  } as unknown as BookCardService;

  return {
    service: new LibraryService(database, userContext, cards),
    calls,
  };
}

describe('LibraryService', () => {
  it('lists items with book card and progress', async () => {
    const { service } = makeHarness();
    const result = await service.list(AUTH, { page: 1, limit: 20, sort: 'recent' });
    expect(result.page.total).toBe(1);
    expect(result.data[0].book.title).toBe('The Book');
    expect(result.data[0].progress).toEqual({
      percentage: 42,
      lastReadAt: '2026-01-03T00:00:00.000Z',
    });
  });

  it('summary aggregates counts and recent items', async () => {
    const { service } = makeHarness();
    const summary = await service.summary(AUTH);
    expect(summary.counts).toEqual({ saved: 1, reading: 2, finished: 0, total: 3 });
    expect(summary.recent[0].book.id).toBe('b1');
  });

  it('setStatus upserts and returns the item', async () => {
    const { service, calls } = makeHarness();
    const item = await service.setStatus(AUTH, 'b1', 'FINISHED');
    expect(item.book.id).toBe('b1');
    expect(calls.join('\n')).toMatch(/INSERT INTO app_database\.user_library/);
  });

  it('setStatus 404s for an unpublished book', async () => {
    const { service } = makeHarness({ published: false });
    await expect(service.setStatus(AUTH, 'b1', 'SAVED')).rejects.toMatchObject({
      code: ErrorCodes.NotFound,
    });
  });

  it('remove issues an idempotent delete', async () => {
    const { service, calls } = makeHarness();
    await service.remove(AUTH, 'b1');
    expect(calls.join('\n')).toMatch(/DELETE FROM app_database\.user_library/);
  });
});
