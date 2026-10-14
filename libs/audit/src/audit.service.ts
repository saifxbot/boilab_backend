import { Injectable } from '@nestjs/common';
import type { PoolClient } from 'pg';
import { DatabaseService } from '@app/database/database.service';

export type AuditActorType = 'USER' | 'STAFF' | 'SYSTEM';
export type AuditOutcome = 'SUCCESS' | 'FAILURE';

export interface AuditEvent {
  actorType: AuditActorType;
  actorUserId?: string | null;
  actorStaffProfileId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  outcome?: AuditOutcome;
  requestId?: string | null;
  beforeData?: unknown;
  afterData?: unknown;
  metadata?: Record<string, unknown>;
}

const INSERT_AUDIT_LOG = `
  INSERT INTO app_database.audit_logs (
    actor_type,
    actor_user_id,
    actor_staff_profile_id,
    action,
    resource_type,
    resource_id,
    outcome,
    request_id,
    before_data,
    after_data,
    metadata
  )
  VALUES (
    $1, $2, $3, $4, $5, $6,
    COALESCE($7, 'SUCCESS'),
    $8,
    $9::jsonb,
    $10::jsonb,
    COALESCE($11::jsonb, '{}'::jsonb)
  )
`;

/**
 * Append-only audit trail for privileged / state-changing actions.
 *
 * Never record bearer tokens, signed URLs, full protected book text, secrets
 * or other sensitive values in any audit field.
 */
@Injectable()
export class AuditService {
  constructor(private readonly database: DatabaseService) {}

  /**
   * Persist one audit record. Pass the active transaction `client` to make the
   * audit write atomic with the business change it describes; omit it for a
   * standalone audit entry on the connection pool.
   */
  async record(
    event: AuditEvent,
    client?: PoolClient,
  ): Promise<void> {
    const values = [
      event.actorType,
      event.actorUserId ?? null,
      event.actorStaffProfileId ?? null,
      event.action,
      event.resourceType,
      event.resourceId ?? null,
      event.outcome ?? null,
      event.requestId ?? null,
      this.toJson(event.beforeData),
      this.toJson(event.afterData),
      this.toJson(event.metadata),
    ];

    if (client) {
      await client.query(INSERT_AUDIT_LOG, values);
      return;
    }

    await this.database.query(INSERT_AUDIT_LOG, values);
  }

  private toJson(value: unknown): string | null {
    return value === undefined || value === null
      ? null
      : JSON.stringify(value);
  }
}
