import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import type { UserContextService } from '@app/auth/user-context.service';
import type { DatabaseService } from '@app/database/database.service';
import type { StorageService } from '@app/storage/storage.service';
import { CatalogService } from './catalog.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };
type QueryFn = (
  text: string,
  values?: unknown[],
) => Promise<QueryResultLike>;

const AUTH = { sub: 's', groups: [], tokenUse: 'access', claims: { iss: 'i' } } as AuthUser;

const SUMMARY = {
  id: 'b1',
  slug: 'the-book',
  title: 'The Book',
  subtitle: null,
  reading_language_id: 'l1',
  published_at: new Date('2026-01-01T00:00:00Z'),
  cover_s3_key: 'covers/b1.jpg',
  authors: [{ id: 'a1', name: 'A', slug: 'a' }],
};

const DETAIL = {
  ...SUMMARY,
  original_title: null,
  description: 'desc',
  source_language_id: 'l1',
  publisher_id: null,
  original_publication_date: null,
  current_version_id: 'v1',
  translators: [],
  genres: [],
  themes: [],
  moods: [],
  preview_enabled: true,
};

interface Options {
  bookRow?: typeof DETAIL | null;
  published?: boolean;
  preview?: {
    enabled: boolean;
    mode: string;
    percentage: string | null;
    sample_file_id: string | null;
    sample_s3_key: string | null;
  } | null;
  user?: { userId: string } | null;
}

function makeHarness(options: Options = {}) {
  const published = options.published !== false;
  const query = jest.fn<ReturnType<QueryFn>, Parameters<QueryFn>>(
    (sql: string) => {
      if (/count\(\*\)/.test(sql)) {
        return Promise.resolve({ rows: [{ total: '1' }], rowCount: 1 });
      }
      if (/FROM app_database\.books b\s+WHERE b\.id = \$1/.test(sql)) {
        const row = options.bookRow === undefined ? DETAIL : options.bookRow;
        return Promise.resolve({ rows: row ? [row] : [], rowCount: row ? 1 : 0 });
      }
      if (/SELECT 1 FROM app_database\.books WHERE id = \$1/.test(sql)) {
        return Promise.resolve({ rows: published ? [{}] : [], rowCount: published ? 1 : 0 });
      }
      if (/FROM app_database\.preview_settings ps/.test(sql)) {
        const p = options.preview ?? null;
        return Promise.resolve({ rows: p ? [p] : [], rowCount: p ? 1 : 0 });
      }
      if (/reading_progress/.test(sql)) {
        return Promise.resolve({
          rows: [{ library_status: 'READING', percentage: '42.00', last_read_at: new Date() }],
          rowCount: 1,
        });
      }
      // list query
      return Promise.resolve({ rows: [SUMMARY], rowCount: 1 });
    },
  );

  const signFn = jest.fn().mockResolvedValue({
    url: 'https://signed/x',
    expiresAt: '2026-01-01T00:05:00Z',
    delivery: 's3',
  });
  const storage = {
    createProtectedContentUrl: signFn,
  } as unknown as StorageService;

  const userContext = {
    resolveOptional: jest.fn().mockResolvedValue(options.user ?? null),
  } as unknown as UserContextService;

  const database = { query } as unknown as DatabaseService;
  return {
    service: new CatalogService(database, storage, userContext),
    signFn,
  };
}

describe('CatalogService', () => {
  it('lists books with signed covers and a page envelope', async () => {
    const { service, signFn } = makeHarness();
    const result = await service.listBooks({ page: 1, limit: 20, sort: 'newest' });
    expect(result.data[0].coverUrl).toBe('https://signed/x');
    expect(result.page.total).toBe(1);
    expect(signFn).toHaveBeenCalledWith('covers/b1.jpg');
  });

  it('returns 404 for an unknown/unpublished book', async () => {
    const { service } = makeHarness({ bookRow: null });
    await expect(service.getBook('missing', undefined)).rejects.toMatchObject({
      code: ErrorCodes.NotFound,
    });
  });

  it('returns LOGIN_REQUIRED access state for a guest', async () => {
    const { service } = makeHarness({ user: null });
    const detail = await service.getBook('b1', undefined);
    expect(detail.accessState).toMatchObject({
      canRead: false,
      reason: 'LOGIN_REQUIRED',
      previewAvailable: true,
    });
    expect(detail.readingState).toBeNull();
  });

  it('enriches with reading state when authenticated', async () => {
    const { service } = makeHarness({ user: { userId: 'u1' } });
    const detail = await service.getBook('b1', AUTH);
    expect(detail.accessState.canRead).toBe(true);
    expect(detail.readingState).toMatchObject({
      libraryStatus: 'READING',
      progressPercentage: 42,
    });
  });

  it('reports preview policy', async () => {
    const { service } = makeHarness({
      preview: { enabled: true, mode: 'PERCENTAGE', percentage: '10.00', sample_file_id: null, sample_s3_key: 'samples/b1.epub' },
    });
    const preview = await service.getPreview('b1');
    expect(preview).toMatchObject({ enabled: true, mode: 'PERCENTAGE', percentage: 10, sampleAvailable: true });
  });

  it('404s preview-access when preview is disabled', async () => {
    const { service } = makeHarness({ preview: { enabled: false, mode: 'PERCENTAGE', percentage: null, sample_file_id: null, sample_s3_key: null } });
    await expect(service.getPreviewAccess('b1')).rejects.toMatchObject({ code: ErrorCodes.NotFound });
  });

  it('404s preview-access when no sample file exists', async () => {
    const { service } = makeHarness({ preview: { enabled: true, mode: 'PERCENTAGE', percentage: '10.00', sample_file_id: null, sample_s3_key: null } });
    await expect(service.getPreviewAccess('b1')).rejects.toMatchObject({ code: ErrorCodes.NotFound });
  });

  it('signs the sample for preview-access', async () => {
    const { service } = makeHarness({
      preview: { enabled: true, mode: 'PERCENTAGE', percentage: '10.00', sample_file_id: null, sample_s3_key: 'samples/b1.epub' },
    });
    const access = await service.getPreviewAccess('b1');
    expect(access).toMatchObject({ url: 'https://signed/x', mode: 'PERCENTAGE', percentage: 10 });
  });
});
