import { Module } from '@nestjs/common';
@Module({})
export class SearchModule {}

/**
 * PostgreSQL FTS + pg_trgm search contract.
 * Controllers/services/DTOs are implemented endpoint-by-endpoint from API Spec v1.2.
 * Database assumptions are intentionally deferred.
 */
