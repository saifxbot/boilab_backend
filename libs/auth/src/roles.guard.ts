import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, type StaffRole } from '@app/common/decorators/roles.decorator';
import type { AuthUser } from './auth-user';

/**
 * Minimum-role access classes from API v1.2.
 *
 * This intentionally models REVIEWER < EDITOR < ADMIN < SUPER_ADMIN for
 * coarse endpoint access only. Granular editorial capabilities should migrate
 * to @Permissions(...) once the RBAC database model is designed.
 */
const rank: Record<StaffRole, number> = {
  REVIEWER: 1,
  EDITOR: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const required = this.reflector.getAllAndOverride<StaffRole>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required) return true;

    const auth = context.switchToHttp().getRequest<{ auth?: AuthUser }>().auth;
    const callerRank = Math.max(0, ...(auth?.groups ?? []).map((g) => rank[g as StaffRole] ?? 0));
    if (callerRank < rank[required]) throw new ForbiddenException('Insufficient staff role.');
    return true;
  }
}
