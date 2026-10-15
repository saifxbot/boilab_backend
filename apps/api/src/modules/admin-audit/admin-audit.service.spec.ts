import { ErrorCodes } from '@app/api-contract/error-codes';
import type { DatabaseService } from '@app/database/database.service';
import { AdminAuditService } from './admin-audit.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };
type QueryFn = (
  text: string,
  values?: unknown[],
) => Promise<QueryResultLike>;

const ROW = {
  id: 'al1',
  actor_type: 'STAFF',
  actor_user_id: null,
  actor_staff_profile_id: 'sp1',
  action: 'BOOK_CREATED',
  resource_type: 'book',
  resource_id: 'b1',
  outcome: 'SUCCESS',
  request_id: 'req',
  created_at: new Date('2026-01-01T00:00:00Z'),
  before_data: null,
  after_data: { title: 'x' },
  metadata: { slug: 's' },
};

function makeHarness(options: { exists?: boolean } = {}) {
  const capturedValues: unknown[][] = [];
  const poolQuery = jest.fn<ReturnType<QueryFn>, Parameters<QueryFn>>(
    (sql: string, values?: unknown[]) => {
      capturedValues.push(values ?? []);
      if (/count\(\*\)/.test(sql)) {
        return Promise.resolve({ rows: [{ total: '1' }], rowCount: 1 });
      }
      if (/WHERE id = \$1/.test(sql)) {
        return Promise.resolve({
          rows: options.exists === false ? [] : [ROW],
          rowCount: options.exists === false ? 0 : 1,
        });
      }
      return Promise.resolve({ rows: [ROW], rowCount: 1 });
    },
  );
  const database = { query: poolQuery } as unknown as DatabaseService;
  const service = new AdminAuditService(database);
  return { service, capturedValues };
}

describe('AdminAuditService', () => {
  it('lists audit entries with a page envelope', async () => {
    const { service } = makeHarness();
    const result = await service.list({ page: 1, limit: 20 });
    expect(result.data[0]).toMatchObject({ id: 'al1', action: 'BOOK_CREATED' });
    expect(result.page.total).toBe(1);
  });

  it('applies filters as parameters', async () => {
    const { service, capturedValues } = makeHarness();
    await service.list({
      page: 1,
      limit: 20,
      actorType: 'STAFF',
      resourceType: 'book',
    });
    // the list query (2nd call) carries the two filter values plus limit/offset
    const listValues = capturedValues[1];
    expect(listValues).toEqual(expect.arrayContaining(['STAFF', 'book']));
  });

  it('returns detail including before/after/metadata', async () => {
    const { service } = makeHarness();
    const result = await service.get('al1');
    expect(result.afterData).toEqual({ title: 'x' });
    expect(result.metadata).toEqual({ slug: 's' });
  });

  it('returns 404 for a missing entry', async () => {
    const { service } = makeHarness({ exists: false });
    await expect(service.get('missing')).rejects.toMatchObject({
      code: ErrorCodes.NotFound,
    });
  });
});
