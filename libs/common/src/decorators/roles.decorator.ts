import { SetMetadata } from '@nestjs/common';
export const ROLES_KEY = 'minimumStaffRole';
export type StaffRole = 'REVIEWER' | 'EDITOR' | 'ADMIN' | 'SUPER_ADMIN';
export const MinimumRole = (role: StaffRole) => SetMetadata(ROLES_KEY, role);
