import { ConflictException, Injectable } from '@nestjs/common';

export interface SuperAdminSafetySnapshot {
  activeSuperAdminCount: number;
  targetIsActiveSuperAdmin: boolean;
}

@Injectable()
export class SuperAdminSafetyPolicy {
  assertCanRemoveOrDisable(snapshot: SuperAdminSafetySnapshot): void {
    if (snapshot.targetIsActiveSuperAdmin && snapshot.activeSuperAdminCount <= 1) {
      throw new ConflictException('At least one ACTIVE SUPER_ADMIN must remain.');
    }
  }
}

// Important: the real check must run inside the same PostgreSQL transaction/lock
// as the role/status mutation. This in-memory policy alone is not sufficient for concurrency safety.
