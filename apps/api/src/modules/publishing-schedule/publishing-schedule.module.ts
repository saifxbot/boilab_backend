import { Module } from '@nestjs/common';
@Module({})
export class PublishingScheduleModule {}

/**
 * Durable scheduled publish/unpublish control plane.
 * Controllers/services/DTOs are implemented endpoint-by-endpoint from API Spec v1.2.
 * Database assumptions are intentionally deferred.
 */
