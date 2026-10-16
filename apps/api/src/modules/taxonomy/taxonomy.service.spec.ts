import type { DatabaseService } from '@app/database/database.service';
import { TaxonomyService } from './taxonomy.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };

describe('TaxonomyService', () => {
  it('lists active genres with published-book counts', async () => {
    let capturedSql = '';
    const query = jest.fn((sql: string): Promise<QueryResultLike> => {
      capturedSql = sql;
      return Promise.resolve({
        rows: [
          {
            id: 'g1',
            slug: 'horror',
            name: 'Horror',
            description: null,
            display_order: 0,
            book_count: '3',
          },
        ],
        rowCount: 1,
      });
    });
    const database = { query } as unknown as DatabaseService;
    const service = new TaxonomyService(database);

    const result = await service.listGenres();
    expect(capturedSql).toContain('is_active = true');
    expect(result.data[0]).toEqual({
      id: 'g1',
      slug: 'horror',
      name: 'Horror',
      description: null,
      displayOrder: 0,
      bookCount: 3,
    });
  });
});
