import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import type { DomainEvent } from './domain-event';

const INSERT_OUTBOX_EVENT = `
  INSERT INTO app_database.outbox_events (
    aggregate_type,
    aggregate_id,
    event_type,
    payload,
    dedupe_key
  )
  VALUES ($1, $2, $3, $4::jsonb, $5)
  ON CONFLICT (dedupe_key) WHERE dedupe_key IS NOT NULL DO NOTHING
`;

/**
 * Transactional outbox writer.
 *
 * Domain events are persisted inside the SAME transaction as the business-state
 * change (the caller passes that transaction's `client`), so an event becomes
 * visible to the dispatcher only if the business change commits. A worker relays
 * PENDING rows to the queue/FCM later. Duplicate `dedupeKey`s are ignored.
 */
@Injectable()
export class OutboxService {
  async enqueueInTransaction(
    event: DomainEvent,
    client: PoolClient,
  ): Promise<void> {
    await client.query(INSERT_OUTBOX_EVENT, [
      event.aggregateType,
      event.aggregateId,
      event.eventType,
      JSON.stringify(event.payload ?? {}),
      event.dedupeKey ?? null,
    ]);
  }
}
