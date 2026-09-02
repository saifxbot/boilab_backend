import { Injectable } from '@nestjs/common';
import type { DomainEvent } from './domain-event';

@Injectable()
export class OutboxService {
  async enqueueInTransaction(_event: DomainEvent, _transactionContext?: unknown): Promise<void> {
    // PostgreSQL outbox_events persistence is added with the database design.
    // The intent is atomic business-state + event persistence, followed by worker dispatch.
  }
}
