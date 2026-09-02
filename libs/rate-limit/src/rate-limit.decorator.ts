import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_KEY = 'rateLimitPolicy';

export interface RateLimitPolicy {
  limit: number;
  windowSeconds: number;
  scope: 'ip' | 'user' | 'user-or-ip';
}

/**
 * Application-level sliding-window limit backed by Redis.
 * WAF remains the coarse network/IP abuse layer.
 */
export const RateLimit = (policy: RateLimitPolicy) => SetMetadata(RATE_LIMIT_KEY, policy);
