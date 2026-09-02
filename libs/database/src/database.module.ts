import { Global, Module } from '@nestjs/common';
import { DatabaseConnectivityService } from './database-connectivity.service';

@Global()
@Module({
  providers: [DatabaseConnectivityService],
  exports: [DatabaseConnectivityService],
})
export class DatabaseModule {}

/**
 * This module intentionally has no business ORM/models yet.
 * The connectivity probe is schema-independent (`SELECT 1`) so production
 * readiness can verify PostgreSQL before the ERD/Prisma design is finalized.
 */
