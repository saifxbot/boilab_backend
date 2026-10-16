import { BookAccessPolicyService } from '@app/access-policy/book-access-policy.service';
import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import type { UserContextService } from '@app/auth/user-context.service';
import type { DatabaseService } from '@app/database/database.service';
import type { StorageService } from '@app/storage/storage.service';
import { ReaderAccessService } from './reader-access.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };

const AUTH = {
  sub: 's',
  groups: [],
  tokenUse: 'access',
  claims: { iss: 'i' },
} as AuthUser;

interface Options {
  book?: { id: string; status: string; current_version_id: string | null } | null;
  version?: { id: string; version_label: string; format: string; status: string } | null;
  epubKey?: string | null;
  locator?: Record<string, unknown> | null;
  user?: { userId: string } | null;
}

function makeHarness(options: Options = {}) {
  const book =
    options.book === undefined
      ? { id: 'b1', status: 'PUBLISHED', current_version_id: 'v1' }
      : options.book;
  const version =
    options.version === undefined
      ? { id: 'v1', version_label: '1.2', format: 'EPUB3', status: 'ACTIVE' }
      : options.version;

  const query = (sql: string): Promise<QueryResultLike> => {
    if (/FROM app_database\.books WHERE id/.test(sql)) {
      return Promise.resolve({ rows: book ? [book] : [], rowCount: book ? 1 : 0 });
    }
    if (/FROM app_database\.book_versions/.test(sql)) {
      return Promise.resolve({
        rows: version ? [version] : [],
        rowCount: version ? 1 : 0,
      });
    }
    if (/FROM app_database\.book_files/.test(sql)) {
      const key = options.epubKey === undefined ? 'epubs/b1.epub' : options.epubKey;
      return Promise.resolve({
        rows: key ? [{ s3_key: key }] : [],
        rowCount: key ? 1 : 0,
      });
    }
    if (/FROM app_database\.reading_progress/.test(sql)) {
      const loc = options.locator ?? null;
      return Promise.resolve({ rows: loc ? [{ locator: loc }] : [], rowCount: loc ? 1 : 0 });
    }
    return Promise.resolve({ rows: [], rowCount: 0 });
  };

  const database = { query: jest.fn(query) } as unknown as DatabaseService;
  const storage = {
    createProtectedContentUrl: jest.fn().mockResolvedValue({
      url: 'https://signed/x',
      expiresAt: '2026-01-01T00:05:00Z',
      delivery: 's3',
    }),
  } as unknown as StorageService;
  const userContext = {
    resolve: jest.fn().mockResolvedValue(options.user ?? { userId: 'u1' }),
  } as unknown as UserContextService;

  const service = new ReaderAccessService(
    database,
    storage,
    userContext,
    new BookAccessPolicyService(),
  );
  return { service };
}

describe('ReaderAccessService', () => {
  it('grants a signed URL with version, format and resume locator', async () => {
    const { service } = makeHarness({ locator: { href: 'ch1.xhtml' } });
    const grant = await service.grantAccess(AUTH, 'b1', {});
    expect(grant).toMatchObject({
      bookId: 'b1',
      bookVersion: '1.2',
      format: 'EPUB3',
      url: 'https://signed/x',
      resumeLocator: { href: 'ch1.xhtml' },
    });
  });

  it('returns null resumeLocator when no progress exists', async () => {
    const { service } = makeHarness({ locator: null });
    const grant = await service.grantAccess(AUTH, 'b1', {});
    expect(grant.resumeLocator).toBeNull();
  });

  it('404s when the book is missing or unpublished', async () => {
    const { service } = makeHarness({ book: null });
    await expect(service.grantAccess(AUTH, 'missing', {})).rejects.toMatchObject({
      code: ErrorCodes.NotFound,
    });
    const draft = makeHarness({
      book: { id: 'b1', status: 'DRAFT', current_version_id: 'v1' },
    });
    await expect(draft.service.grantAccess(AUTH, 'b1', {})).rejects.toMatchObject({
      code: ErrorCodes.NotFound,
    });
  });

  it('409s when there is no active version', async () => {
    const { service } = makeHarness({ version: null });
    await expect(service.grantAccess(AUTH, 'b1', {})).rejects.toMatchObject({
      code: ErrorCodes.Conflict,
    });
  });

  it('409s when the active version has no EPUB asset', async () => {
    const { service } = makeHarness({ epubKey: null });
    await expect(service.grantAccess(AUTH, 'b1', {})).rejects.toMatchObject({
      code: ErrorCodes.Conflict,
    });
  });

  it('access-status reports canRead with the current version', async () => {
    const { service } = makeHarness();
    const status = await service.getAccessStatus(AUTH, 'b1');
    expect(status).toEqual({ canRead: true, reason: null, currentVersion: '1.2' });
  });

  it('access-status returns BOOK_NOT_AVAILABLE for a missing book without leaking existence', async () => {
    const { service } = makeHarness({ book: null });
    const status = await service.getAccessStatus(AUTH, 'missing');
    expect(status).toEqual({
      canRead: false,
      reason: 'BOOK_NOT_AVAILABLE',
      currentVersion: null,
    });
  });
});
