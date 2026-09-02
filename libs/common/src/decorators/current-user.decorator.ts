import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '@app/auth/auth-user';

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest<{ auth: AuthUser }>().auth;
});
