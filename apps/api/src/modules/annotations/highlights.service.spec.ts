import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import type { UserContextService } from '@app/auth/user-context.service';
import type { DatabaseService } from '@app/database/database.service';
import { AnnotationSupportService } from './annotation-support.service';
import { HighlightsService } from './highlights.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };

const AUTH = {
  sub: 's',
  groups: [],
  tokenUse: 'access',
  claims: { iss: 'i' },
} as AuthUser;

function row(overrides: Record<string, unknown> = {}) {
  return {
    id: 'hl1',
    book_id: 'b1',
    book_version_id: 'v1',
    locator: { href: 'ch1.xhtml' },
    selected_text: 'hello',
    style: null,
    locator_stale: false,
    revision: 1,
    created_at: new Date('2026-01-01T00:00:00Z'),
    updated_at: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

function makeHarness(options: { owned?: Record<string, unknown> | null } = {}) {
  const query = (sql: string): Promise<QueryResultLike> => {
    if (/SELECT 1 FROM app_database\.books WHERE id/.test(sql)) {
      return Promise.resolve({ rows: [{}], rowCount: 1 });
    }
    if (/JOIN app_database\.book_versions bv/.test(sql)) {
      return Promise.resolve({ rows: [{ id: 'v1' }], rowCount: 1 });
    }
    if (/INSERT INTO app_database\.highlights/.test(sql)) {
      return Promise.resolve({ rows: [row()], rowCount: 1 });
    }
    if (/UPDATE app_database\.highlights/.test(sql)) {
      return Promise.resolve({
        rows: [row({ style: 'yellow', selected_text: 'hi', revision: 2 })],
        rowCount: 1,
      });
    }
    if (/WHERE id = \$1 AND user_id = \$2/.test(sql)) {
      const r = options.owned === undefined ? row() : options.owned;
      return Promise.resolve({ rows: r ? [r] : [], rowCount: r ? 1 : 0 });
    }
    return Promise.resolve({ rows: [], rowCount: 0 });
  };

  const database = { query: jest.fn(query) } as unknown as DatabaseService;
  const userContext = {
    resolve: jest.fn().mockResolvedValue({ userId: 'u1' }),
  } as unknown as UserContextService;
  const support = new AnnotationSupportService(database);
  return { service: new HighlightsService(database, userContext, support) };
}

describe('HighlightsService', () => {
  it('creates a highlight with selected text', async () => {
    const { service } = makeHarness();
    const hl = await service.create(AUTH, 'b1', {
      locator: { href: 'ch1.xhtml' },
      selectedText: 'hello',
    });
    expect(hl).toMatchObject({ id: 'hl1', selectedText: 'hello', bookVersionId: 'v1' });
  });

  it('updates style and text', async () => {
    const { service } = makeHarness();
    const hl = await service.update(AUTH, 'hl1', { style: 'yellow', selectedText: 'hi' });
    expect(hl.style).toBe('yellow');
    expect(hl.selectedText).toBe('hi');
    expect(hl.revision).toBe(2);
  });

  it('404s update for a highlight the user does not own', async () => {
    const { service } = makeHarness({ owned: null });
    await expect(service.update(AUTH, 'hl1', { style: 'x' })).rejects.toMatchObject({
      code: ErrorCodes.NotFound,
    });
  });
});
