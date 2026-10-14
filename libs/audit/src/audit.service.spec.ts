import type { PoolClient } from 'pg';
import type { DatabaseService } from '@app/database/database.service';
import { AuditService, type AuditEvent } from './audit.service';

type QueryFn = (
  text: string,
  values: unknown[],
) => Promise<{ rows: unknown[]; rowCount: number }>;

function makeQuery() {
  return jest
    .fn<ReturnType<QueryFn>, Parameters<QueryFn>>()
    .mockResolvedValue({ rows: [], rowCount: 1 });
}

function makeDatabase() {
  const query = makeQuery();
  return { query, service: { query } as unknown as DatabaseService };
}

const BASE_EVENT: AuditEvent = {
  actorType: 'STAFF',
  actorStaffProfileId: 'staff-1',
  action: 'BOOK_PUBLISHED',
  resourceType: 'book',
  resourceId: 'book-1',
  requestId: 'req-1',
};

describe('AuditService', () => {
  it('inserts an audit row on the pool when no client is given', async () => {
    const { query, service } = makeDatabase();
    const audit = new AuditService(service);

    await audit.record(BASE_EVENT);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, values] = query.mock.calls[0];
    expect(sql).toContain('INSERT INTO app_database.audit_logs');
    expect(values).toEqual([
      'STAFF',
      null,
      'staff-1',
      'BOOK_PUBLISHED',
      'book',
      'book-1',
      null,
      'req-1',
      null,
      null,
      null,
    ]);
  });

  it('uses the transaction client when provided (atomic with the business change)', async () => {
    const { query: poolQuery, service } = makeDatabase();
    const clientQuery = makeQuery();
    const client = { query: clientQuery } as unknown as PoolClient;
    const audit = new AuditService(service);

    await audit.record(BASE_EVENT, client);

    expect(clientQuery).toHaveBeenCalledTimes(1);
    expect(poolQuery).not.toHaveBeenCalled();
  });

  it('serializes before/after/metadata as JSON and passes outcome through', async () => {
    const { query, service } = makeDatabase();
    const audit = new AuditService(service);

    await audit.record({
      ...BASE_EVENT,
      outcome: 'FAILURE',
      beforeData: { status: 'DRAFT' },
      afterData: { status: 'PUBLISHED' },
      metadata: { reason: 'manual' },
    });

    const [, values] = query.mock.calls[0];
    expect(values[6]).toBe('FAILURE');
    expect(values[8]).toBe(JSON.stringify({ status: 'DRAFT' }));
    expect(values[9]).toBe(JSON.stringify({ status: 'PUBLISHED' }));
    expect(values[10]).toBe(JSON.stringify({ reason: 'manual' }));
  });
});
