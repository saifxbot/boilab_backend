import type { DatabaseService } from '@app/database/database.service';
import { LanguagesService } from './languages.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };

const ROW = {
  id: 'l1',
  code: 'bn',
  name: 'Bengali',
  native_name: 'বাংলা',
  display_order: 0,
};

describe('LanguagesService', () => {
  it('returns active languages mapped to the public shape', async () => {
    let capturedSql = '';
    const query = jest.fn((sql: string): Promise<QueryResultLike> => {
      capturedSql = sql;
      return Promise.resolve({ rows: [ROW], rowCount: 1 });
    });
    const database = { query } as unknown as DatabaseService;
    const service = new LanguagesService(database);

    const result = await service.listActive();
    expect(capturedSql).toContain('is_active = true');
    expect(result.data[0]).toEqual({
      id: 'l1',
      code: 'bn',
      name: 'Bengali',
      nativeName: 'বাংলা',
      displayOrder: 0,
    });
  });
});
