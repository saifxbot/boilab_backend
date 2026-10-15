import { HttpStatus, Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { ErrorCodes } from '@app/api-contract/error-codes';
import { ApiException } from '@app/common/exceptions/api.exception';
import { DatabaseService } from '@app/database/database.service';
import type { ListAuditQueryDto } from './dto/list-audit-query.dto';
import type {
  AuditListResponseDto,
  AuditLogDetailDto,
  AuditLogSummaryDto,
} from './dto/audit-response.dto';

interface AuditRow extends QueryResultRow {
  id: string;
  actor_type: string;
  actor_user_id: string | null;
  actor_staff_profile_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  outcome: string;
  request_id: string | null;
  created_at: Date;
}

interface AuditDetailRow extends AuditRow {
  before_data: unknown;
  after_data: unknown;
  metadata: unknown;
}

const SUMMARY_COLUMNS = `
  id, actor_type, actor_user_id, actor_staff_profile_id, action,
  resource_type, resource_id, outcome, request_id, created_at
`;

@Injectable()
export class AdminAuditService {
  constructor(private readonly database: DatabaseService) {}

  async list(query: ListAuditQueryDto): Promise<AuditListResponseDto> {
    const conditions: string[] = [];
    const values: unknown[] = [];

    const add = (clause: (p: string) => string, value: unknown): void => {
      values.push(value);
      conditions.push(clause(`$${values.length}`));
    };

    if (query.actorType) add((p) => `actor_type = ${p}`, query.actorType);
    if (query.action) add((p) => `action = ${p}`, query.action);
    if (query.resourceType)
      add((p) => `resource_type = ${p}`, query.resourceType);
    if (query.resourceId)
      add((p) => `resource_id = ${p}::uuid`, query.resourceId);
    if (query.actorUserId)
      add((p) => `actor_user_id = ${p}::uuid`, query.actorUserId);
    if (query.actorStaffProfileId)
      add((p) => `actor_staff_profile_id = ${p}::uuid`, query.actorStaffProfileId);
    if (query.from) add((p) => `created_at >= ${p}::timestamptz`, query.from);
    if (query.to) add((p) => `created_at < ${p}::timestamptz`, query.to);

    const where = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const totalResult = await this.database.query<{ total: string }>(
      `SELECT count(*)::text AS total FROM app_database.audit_logs ${where}`,
      values,
    );
    const total = Number(totalResult.rows[0].total);

    const offset = (query.page - 1) * query.limit;
    const rows = await this.database.query<AuditRow>(
      `
        SELECT ${SUMMARY_COLUMNS}
        FROM app_database.audit_logs
        ${where}
        ORDER BY created_at DESC, id DESC
        LIMIT $${values.length + 1} OFFSET $${values.length + 2}
      `,
      [...values, query.limit, offset],
    );

    return {
      data: rows.rows.map((row) => this.toSummary(row)),
      page: {
        number: query.page,
        limit: query.limit,
        total,
        hasNext: offset + rows.rows.length < total,
      },
    };
  }

  async get(auditId: string): Promise<AuditLogDetailDto> {
    const result = await this.database.query<AuditDetailRow>(
      `
        SELECT ${SUMMARY_COLUMNS}, before_data, after_data, metadata
        FROM app_database.audit_logs
        WHERE id = $1
        LIMIT 1
      `,
      [auditId],
    );
    const row = result.rows[0];
    if (!row) {
      throw new ApiException(
        ErrorCodes.NotFound,
        'Audit log entry not found.',
        HttpStatus.NOT_FOUND,
      );
    }
    return {
      ...this.toSummary(row),
      beforeData: row.before_data ?? null,
      afterData: row.after_data ?? null,
      metadata: (row.metadata as Record<string, unknown>) ?? {},
    };
  }

  private toSummary(row: AuditRow): AuditLogSummaryDto {
    return {
      id: row.id,
      actorType: row.actor_type,
      actorUserId: row.actor_user_id,
      actorStaffProfileId: row.actor_staff_profile_id,
      action: row.action,
      resourceType: row.resource_type,
      resourceId: row.resource_id,
      outcome: row.outcome,
      requestId: row.request_id,
      createdAt: row.created_at.toISOString(),
    };
  }
}
