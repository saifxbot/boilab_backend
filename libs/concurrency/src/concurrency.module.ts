import { Global, Module } from '@nestjs/common';
import { ConcurrencyService } from './concurrency.service';
import { IfMatchGuard } from './if-match.guard';
@Global() @Module({ providers: [ConcurrencyService, IfMatchGuard], exports: [ConcurrencyService, IfMatchGuard] })
export class ConcurrencyModule {}
