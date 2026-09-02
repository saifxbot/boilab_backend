import { Global, Module } from '@nestjs/common';
import { IdempotencyGuard } from './idempotency.guard';
import { IdempotencyService } from './idempotency.service';
@Global() @Module({ providers: [IdempotencyService, IdempotencyGuard], exports: [IdempotencyService, IdempotencyGuard] })
export class IdempotencyModule {}
