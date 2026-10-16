import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import type { UserContextService } from '@app/auth/user-context.service';
import type { DatabaseService } from '@app/database/database.service';
import { AnnotationSupportService } from './annotation-support.service';
import { BookmarksService } from './bookmarks.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };

const AUTH = {
  sub: 's',
  groups: [],
  tokenUse: 'access',
  claims: { iss: 'i' },
} as AuthUser;

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: 'bm1',
    book_id: 'b1',
    book_version_id: 'v1',
    locator: { href: 'ch1.xhtml' },
    label: null,
    locator_stale: false,
    revision: 1,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

interface Options {
  published?: boolean;
  activeVersion?: boolean;
  insertReturns?: boolean;
  owned?: Record<string, unknown> | null;
}

function makeHarness(options: Options = {}) {
  const calls: string[] = [];
  const query = (sql: string): Promise<QueryResultLike> => {
    calls.push(sql);
    if (/SELECT 1 FROM app_database\.books WHERE id/.test(sql)) {
      const ok = options.published !== false;
      return Promise.resolve({ rows: ok ? [{}] : [], rowCount: ok ? 1 : 0 });
    }
    if (/JOIN app_database\.book_versions bv ON bv\.id = b\.current_version_id/.test(sql)) {
      const ok = options.activeVersion !== false;
      return Promise.resolve({ rows: ok ? [{ id: 'v1' }] : [], rowCount: ok ? 1 : 0 });
    }
    if (/count\(\*\)::text AS total FROM app_database\.bookmarks/.test(sql)) {
      return Promise.resolve({ rows: [{ total: '1' }], rowCount: 1 });
    }
    if (/INSERT INTO app_database\.bookmarks/.test(sql)) {
      const ret = options.insertReturns !== false;
      return Promise.resolve({ rows: ret ? [row()] : [], rowCount: ret ? 1 : 0 });
    }
    if (/UPDATE app_database\.bookmarks/.test(sql)) {
      return Promise.resolve({ rows: [row({ label: 'Updated', revision: 2 })], rowCount: 1 });
    }
    if (/WHERE user_id = \$1 AND book_version_id = \$2/.test(sql)) {
      return Promise.resolve({ rows: [row({ id: 'existing' })], rowCount: 1 }); // dup lookup
    }
    if (/WHERE id = \$1 AND user_id = \$2/.test(sql)) {
      const r = options.owned === undefined ? row() : options.owned;
      return Promise.resolve({ rows: r ? [r] : [], rowCount: r ? 1 : 0 });
    }
    if (/FROM app_database\.bookmarks/.test(sql)) {
      return Promise.resolve({ rows: [row()], rowCount: 1 }); // list
    }
    return Promise.resolve({ rows: [], rowCount: 0 });
  };

  const database = { query: jest.fn(query) } as unknown as DatabaseService;
  const userContext = {
    resolve: jest.fn().mockResolvedValue({ userId: 'u1' }),
  } as unknown as UserContextService;
  const support = new AnnotationSupportService(database);
  return { service: new BookmarksService(database, userContext, support), calls };
}

describe('BookmarksService', () => {
  it('creates a bookmark bound to the active version', async () => {
    const { service } = makeHarness();
    const bm = await service.create(AUTH, 'b1', { locator: { href: 'ch1.xhtml' } });
    expect(bm).toMatchObject({ id: 'bm1', bookVersionId: 'v1' });
  });

  it('returns the existing bookmark on duplicate locator', async () => {
    const { service } = makeHarness({ insertReturns: false });
    const bm = await service.create(AUTH, 'b1', { locator: { href: 'ch1.xhtml' } });
    expect(bm.id).toBe('existing');
  });

  it('404s create when the book is not published', async () => {
    const { service } = makeHarness({ published: false });
    await expect(
      service.create(AUTH, 'b1', { locator: { href: 'x' } }),
    ).rejects.toMatchObject({ code: ErrorCodes.NotFound });
  });

  it('409s create when there is no active version', async () => {
    const { service } = makeHarness({ activeVersion: false });
    await expect(
      service.create(AUTH, 'b1', { locator: { href: 'x' } }),
    ).rejects.toMatchObject({ code: ErrorCodes.Conflict });
  });

  it('lists bookmarks with a page envelope', async () => {
    const { service } = makeHarness();
    const res = await service.list(AUTH, 'b1', { page: 1, limit: 50 });
    expect(res.page.total).toBe(1);
    expect(res.data[0].id).toBe('bm1');
  });

  it('updates a bookmark label', async () => {
    const { service } = makeHarness();
    const bm = await service.update(AUTH, 'bm1', { label: 'Updated' });
    expect(bm.label).toBe('Updated');
    expect(bm.revision).toBe(2);
  });

  it('404s update for a bookmark the user does not own', async () => {
    const { service } = makeHarness({ owned: null });
    await expect(service.update(AUTH, 'bm1', { label: 'x' })).rejects.toMatchObject({
      code: ErrorCodes.NotFound,
    });
  });

  it('412s update on a stale If-Match', async () => {
    const { service } = makeHarness();
    await expect(
      service.update(AUTH, 'bm1', { label: 'x' }, '"99"'),
    ).rejects.toMatchObject({ code: ErrorCodes.StaleResourceVersion });
  });

  it('remove issues a soft tombstone update', async () => {
    const { service, calls } = makeHarness();
    await service.remove(AUTH, 'bm1');
    expect(calls.join('\n')).toMatch(/SET deleted_at = now\(\)/);
  });
});
