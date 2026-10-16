import { ErrorCodes } from '@app/api-contract/error-codes';
import type { DatabaseService } from '@app/database/database.service';
import { PublicPeopleService } from './public-people.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };

const ROW = {
  id: 'a1',
  name: 'Algernon Blackwood',
  sort_name: null,
  slug: 'algernon-blackwood',
  bio: null,
  website: null,
};

function makeHarness(exists = true) {
  const query = jest.fn((sql: string): Promise<QueryResultLike> => {
    if (/count\(\*\)/.test(sql)) {
      return Promise.resolve({ rows: [{ total: '1' }], rowCount: 1 });
    }
    if (/WHERE id = \$1 AND is_active = true/.test(sql)) {
      return Promise.resolve({ rows: exists ? [ROW] : [], rowCount: exists ? 1 : 0 });
    }
    return Promise.resolve({ rows: [ROW], rowCount: 1 });
  });
  const database = { query } as unknown as DatabaseService;
  return { service: new PublicPeopleService(database) };
}

describe('PublicPeopleService', () => {
  it('lists active people with a page envelope', async () => {
    const { service } = makeHarness();
    const result = await service.list('AUTHOR', { page: 1, limit: 20 });
    expect(result.data[0]).toMatchObject({ id: 'a1', slug: 'algernon-blackwood' });
    expect(result.page.total).toBe(1);
  });

  it('gets a person by id', async () => {
    const { service } = makeHarness();
    const person = await service.get('TRANSLATOR', 'a1');
    expect(person.name).toBe('Algernon Blackwood');
  });

  it('returns 404 for a missing/inactive person', async () => {
    const { service } = makeHarness(false);
    await expect(service.get('AUTHOR', 'missing')).rejects.toMatchObject({
      code: ErrorCodes.NotFound,
    });
  });
});
