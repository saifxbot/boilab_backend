import { SetMetadata } from '@nestjs/common';
export const AUTH_MODE_KEY = 'authMode';
export type AuthMode = 'public' | 'optional' | 'required';
export const Public = () => SetMetadata(AUTH_MODE_KEY, 'public' satisfies AuthMode);
export const OptionalAuth = () => SetMetadata(AUTH_MODE_KEY, 'optional' satisfies AuthMode);
