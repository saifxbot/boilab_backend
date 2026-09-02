import { Injectable, UnprocessableEntityException } from '@nestjs/common';

@Injectable()
export class IdempotencyService {
  validateKey(key: string): string {
    const normalized = key.trim();
    if (normalized.length < 8 || normalized.length > 128) {
      throw new UnprocessableEntityException('Invalid Idempotency-Key length.');
    }
    return normalized;
  }

  // Durable request/result records will live in PostgreSQL after database design.
  // Redis may accelerate lookups but must never be the only critical replay-protection store.
}
