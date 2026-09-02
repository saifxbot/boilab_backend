import { CallHandler, ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Observable } from 'rxjs';
import { CACHE_POLICY_KEY, type CachePolicy } from './cache-policy.decorator';

@Injectable()
export class CachePolicyInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const policy = this.reflector.getAllAndOverride<CachePolicy>(CACHE_POLICY_KEY, [context.getHandler(), context.getClass()]);
    if (policy) {
      const res = context.switchToHttp().getResponse<{ setHeader(name: string, value: string): void }>();
      if (policy.visibility === 'no-store') res.setHeader('Cache-Control', 'no-store');
      else res.setHeader('Cache-Control', `${policy.visibility}, max-age=${policy.maxAge ?? 0}`);
    }
    return next.handle();
  }
}
