import { Module } from '@nestjs/common';
@Module({})
export class IdentityModule {}

/**
 * GET/PATCH /me, logout, account deletion/export/session surface.
 * Controllers/services/DTOs are implemented endpoint-by-endpoint from API Spec v1.2.
 * Database assumptions are intentionally deferred.
 */
