import { SetMetadata } from '@nestjs/common';
export const CACHE_POLICY_KEY = 'cachePolicy';
export interface CachePolicy { visibility: 'public' | 'private' | 'no-store'; maxAge?: number; }
export const CachePublic = (maxAge: number) => SetMetadata(CACHE_POLICY_KEY, { visibility: 'public', maxAge } satisfies CachePolicy);
export const CachePrivate = (maxAge = 0) => SetMetadata(CACHE_POLICY_KEY, { visibility: 'private', maxAge } satisfies CachePolicy);
export const NoStore = () => SetMetadata(CACHE_POLICY_KEY, { visibility: 'no-store' } satisfies CachePolicy);
