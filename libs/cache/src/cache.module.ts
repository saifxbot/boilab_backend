import { Global, Module } from '@nestjs/common';
import { CachePolicyInterceptor } from './cache-policy.interceptor';
@Global() @Module({ providers: [CachePolicyInterceptor], exports: [CachePolicyInterceptor] })
export class CacheModule {}
