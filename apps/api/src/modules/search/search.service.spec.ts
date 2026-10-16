import type { DatabaseService } from '@app/database/database.service';
import type { StorageService } from '@app/storage/storage.service';
import { SearchService } from './search.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };

const BOOK = {
  id: 'b1',
  slug: 'the-book',
  title: 'The Book',
  subtitle: null,
  cover_s3_key: 'covers/b1.jpg',
  authors: [{ id: 'a1', name: 'Jane', slug: 'jane' }],
};

function makeHarness() {
  const query = (sql: string): Promise<QueryResultLike> => {
    if (/count\(\*\)::text AS total/.test(sql)) {
      return Promise.resolve({ rows: [{ total: '1' }], rowCount: 1 });
    }
    if (/FROM app_database\.books b/.test(sql)) {
      return Promise.resolve({ rows: [BOOK], rowCount: 1 });
    }
    if (/FROM app_database\.authors p/.test(sql)) {
      return Promise.resolve({
        rows: [{ id: 'a1', name: 'Jane', slug: 'jane' }],
        rowCount: 1,
      });
    }
    if (/FROM app_database\.translators p/.test(sql)) {
      return Promise.resolve({ rows: [], rowCount: 0 });
    }
    return Promise.resolve({ rows: [], rowCount: 0 });
  };

  const database = { query: jest.fn(query) } as unknown as DatabaseService;
  const storage = {
    createProtectedContentUrl: jest
      .fn()
      .mockResolvedValue({ url: 'https://signed/x', expiresAt: 'x', delivery: 's3' }),
  } as unknown as StorageService;

  return { service: new SearchService(database, storage) };
}

describe('SearchService', () => {
  it('searches all types and returns no page envelope', async () => {
    const { service } = makeHarness();
    const res = await service.search({ q: 'book', type: 'all', page: 1, limit: 20 });
    expect(res.type).toBe('all');
    expect(res.books[0]).toMatchObject({ id: 'b1', coverUrl: 'https://signed/x' });
    expect(res.authors[0]).toMatchObject({ id: 'a1', name: 'Jane' });
    expect(res.translators).toEqual([]);
    expect(res.page).toBeNull();
  });

  it('paginates a single-type (books) search', async () => {
    const { service } = makeHarness();
    const res = await service.search({ q: 'book', type: 'books', page: 1, limit: 20 });
    expect(res.books).toHaveLength(1);
    expect(res.authors).toEqual([]);
    expect(res.page).toEqual({ number: 1, limit: 20, total: 1, hasNext: false });
  });

  it('paginates a single-type (authors) search', async () => {
    const { service } = makeHarness();
    const res = await service.search({ q: 'jane', type: 'authors', page: 1, limit: 20 });
    expect(res.authors).toHaveLength(1);
    expect(res.books).toEqual([]);
    expect(res.page?.total).toBe(1);
  });
});
