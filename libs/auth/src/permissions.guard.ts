import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '@app/common/decorators/permissions.decorator';
import type { AuthUser } from './auth-user';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;

    const auth = context.switchToHttp().getRequest<{ auth?: AuthUser }>().auth;
    const granted = new Set(auth?.permissions ?? []);
    const allowed = required.every((permission) => granted.has(permission));

    if (!allowed) throw new ForbiddenException('Insufficient permission.');
    return true;
  }
}
