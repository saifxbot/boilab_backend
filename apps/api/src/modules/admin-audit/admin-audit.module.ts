import { Module } from '@nestjs/common';
import { AdminAuditController } from './admin-audit.controller';
import { AdminAuditService } from './admin-audit.service';

/**
 * Audit-log read surface (ADMIN+): filtered list and single-entry detail over
 * the append-only app_database.audit_logs trail.
 */
@Module({
  controllers: [AdminAuditController],
  providers: [AdminAuditService],
})
export class AdminAuditModule {}
