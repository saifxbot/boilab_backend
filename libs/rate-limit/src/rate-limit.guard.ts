import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { randomUUID } from 'crypto';
import type { Response } from 'express';
import { RedisService } from '@app/redis/redis.service';
import type { AuthUser } from '@app/auth/auth-user';
import {
  RATE_LIMIT_KEY,
  type RateLimitPolicy,
} from './rate-limit.decorator';

const SLIDING_WINDOW_SCRIPT = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]
local cutoff = now - window

redis.call('ZREMRANGEBYSCORE', key, '-inf', cutoff)
local count = redis.call('ZCARD', key)

if count >= limit then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retry = window

  if oldest[2] then
    retry = math.max(
      1,
      window - (now - tonumber(oldest[2]))
    )
  end

  redis.call('PEXPIRE', key, window)

  return {0, count, retry}
end

redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, window)

return {1, count + 1, 0}
`;

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly redis: RedisService,
  ) {}

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const policy =
      this.reflector.getAllAndOverride<RateLimitPolicy>(
        RATE_LIMIT_KEY,
        [
          context.getHandler(),
          context.getClass(),
        ],
      );

    if (!policy) {
      return true;
    }

    // Redis is intentionally optional in the current deployment.
    // If it is not configured, allow the request without distributed
    // rate limiting. Once REDIS_URL is configured, the normal limiter
    // becomes active automatically.
    if (!this.redis.enabled || !this.redis.client) {
      return true;
    }

    const req = context
      .switchToHttp()
      .getRequest<{
        ip?: string;
        auth?: AuthUser;
        baseUrl?: string;
        route?: {
          path?: string;
        };
        method?: string;
      }>();

    const res = context
      .switchToHttp()
      .getResponse<Response>();

    const identity =
      policy.scope === 'user'
        ? req.auth?.sub
        : policy.scope === 'ip'
          ? req.ip
          : req.auth?.sub ?? req.ip;

    if (!identity) {
      return true;
    }

    const route =
      `${req.method ?? 'ANY'}:` +
      `${req.baseUrl ?? ''}` +
      `${req.route?.path ?? ''}`;

    const key = this.redis.key(
      'rl',
      route || 'unknown',
      identity,
    );

    const now = Date.now();
    const windowMs =
      policy.windowSeconds * 1000;

    const member =
      `${now}:${randomUUID()}`;

    let result: unknown;

    try {
      result = await this.redis.client.eval(
        SLIDING_WINDOW_SCRIPT,
        1,
        key,
        String(now),
        String(windowMs),
        String(policy.limit),
        member,
      );
    } catch {
      throw new ServiceUnavailableException(
        'Rate-limit dependency unavailable.',
      );
    }

    const [
      allowedRaw,
      countRaw,
      retryMsRaw,
    ] = result as [
      number | string,
      number | string,
      number | string,
    ];

    const allowed =
      Number(allowedRaw) === 1;

    const count =
      Number(countRaw);

    const retryMs =
      Number(retryMsRaw);

    const remaining =
      Math.max(
        0,
        policy.limit - count,
      );

    res.setHeader(
      'RateLimit-Limit',
      String(policy.limit),
    );

    res.setHeader(
      'RateLimit-Remaining',
      String(remaining),
    );

    if (!allowed) {
      const retrySeconds =
        Math.max(
          1,
          Math.ceil(retryMs / 1000),
        );

      res.setHeader(
        'Retry-After',
        String(retrySeconds),
      );

      res.setHeader(
        'RateLimit-Reset',
        String(retrySeconds),
      );

      throw new HttpException(
        'Rate limit exceeded.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}