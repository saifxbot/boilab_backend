export interface DomainEvent<T = unknown> {
  /** Aggregate/root type the event belongs to, e.g. `book`. */
  aggregateType: string;
  /** Aggregate identifier (UUID) the event refers to. */
  aggregateId: string;
  /** Event name, e.g. `BOOK_PUBLISHED`. */
  eventType: string;
  payload: T;
  /**
   * Optional idempotency key. A repeated enqueue with the same non-null key is
   * ignored, so emitting an event is safe to retry.
   */
  dedupeKey?: string | null;
}
