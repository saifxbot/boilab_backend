import type { PoolClient } from 'pg';
import { OutboxService } from './outbox.service';
import type { DomainEvent } from './domain-event';

type QueryFn = (
  text: string,
  values: unknown[],
) => Promise<{ rows: unknown[]; rowCount: number }>;

function makeClient() {
  const query = jest
    .fn<ReturnType<QueryFn>, Parameters<QueryFn>>()
    .mockResolvedValue({ rows: [], rowCount: 1 });
  return { query, client: { query } as unknown as PoolClient };
}

describe('OutboxService', () => {
  it('inserts the event on the transaction client with ON CONFLICT dedupe', async () => {
    const { query, client } = makeClient();
    const outbox = new OutboxService();

    const event: DomainEvent = {
      aggregateType: 'book',
      aggregateId: 'book-1',
      eventType: 'BOOK_PUBLISHED',
      payload: { versionId: 'v1' },
      dedupeKey: 'book-1:BOOK_PUBLISHED',
    };

    await outbox.enqueueInTransaction(event, client);

    expect(query).toHaveBeenCalledTimes(1);
    const [sql, values] = query.mock.calls[0];
    expect(sql).toContain('INSERT INTO app_database.outbox_events');
    expect(sql).toContain(
      'ON CONFLICT (dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING',
    );
    expect(values).toEqual([
      'book',
      'book-1',
      'BOOK_PUBLISHED',
      JSON.stringify({ versionId: 'v1' }),
      'book-1:BOOK_PUBLISHED',
    ]);
  });

  it('defaults payload to {} and dedupeKey to null when omitted', async () => {
    const { query, client } = makeClient();
    const outbox = new OutboxService();

    await outbox.enqueueInTransaction(
      {
        aggregateType: 'book',
        aggregateId: 'b',
        eventType: 'X',
        payload: undefined,
      },
      client,
    );

    const [, values] = query.mock.calls[0];
    expect(values[3]).toBe(JSON.stringify({}));
    expect(values[4]).toBeNull();
  });
});
