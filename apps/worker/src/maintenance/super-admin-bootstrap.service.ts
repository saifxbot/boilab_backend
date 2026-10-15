import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PoolClient } from 'pg';
import { DatabaseService } from '@app/database/database.service';

export interface SuperAdminBootstrapResult {
  issuer: string;
  subject: string;
  userId: string;
  staffProfileId: string;
  roleAssignmentCreated: boolean;
  userCreated: boolean;
}

/**
 * One-off bootstrap for the very first ACTIVE SUPER_ADMIN.
 *
 * The RBAC safety invariant and StaffContextService both require an existing
 * active super admin, and the staff-management endpoints are P1 — so the first
 * one cannot be created through the API. This seeds it directly and idempotently.
 *
 * Note: this only establishes the internal DB staff identity. The person must
 * also belong to the SUPER_ADMIN group in Cognito for their token to carry the
 * role that RolesGuard checks.
 */
@Injectable()
export class SuperAdminBootstrapService {
  private readonly logger = new Logger(SuperAdminBootstrapService.name);

  constructor(
    private readonly database: DatabaseService,
    private readonly config: ConfigService,
  ) {}

  async run(
    subject: string,
    email?: string,
    issuerOverride?: string,
  ): Promise<SuperAdminBootstrapResult> {
    const normalizedSubject = subject.trim();
    if (!normalizedSubject) {
      throw new Error('A Cognito subject is required.');
    }
    const issuer = (issuerOverride?.trim() || this.resolveIssuer()).trim();

    const result = await this.database.withTransaction((client) =>
      this.seed(client, issuer, normalizedSubject, email),
    );

    this.logger.log(
      JSON.stringify({
        event: 'super_admin_bootstrap',
        ...result,
        note: 'Ensure this identity is also in the SUPER_ADMIN Cognito group.',
      }),
    );

    return result;
  }

  private async seed(
    client: PoolClient,
    issuer: string,
    subject: string,
    email?: string,
  ): Promise<SuperAdminBootstrapResult> {
    await client.query(`
      INSERT INTO app_database.roles (key, name, is_system, is_active)
      VALUES
        ('REVIEWER', 'Reviewer', true, true),
        ('EDITOR', 'Editor', true, true),
        ('ADMIN', 'Admin', true, true),
        ('SUPER_ADMIN', 'Super Admin', true, true)
      ON CONFLICT (key) DO NOTHING
    `);

    const roleResult = await client.query<{ id: string }>(
      `SELECT id FROM app_database.roles WHERE key = 'SUPER_ADMIN'`,
    );
    const roleId = roleResult.rows[0].id;

    const { userId, userCreated } = await this.resolveUser(
      client,
      issuer,
      subject,
      email,
    );

    const { staffProfileId, wasInactive } = await this.resolveStaffProfile(
      client,
      userId,
    );

    const assignmentExists = await client.query(
      `
        SELECT 1 FROM app_database.role_assignments
        WHERE staff_profile_id = $1 AND role_id = $2 AND revoked_at IS NULL
      `,
      [staffProfileId, roleId],
    );
    let roleAssignmentCreated = false;
    if (assignmentExists.rowCount === 0) {
      await client.query(
        `
          INSERT INTO app_database.role_assignments (staff_profile_id, role_id)
          VALUES ($1, $2)
        `,
        [staffProfileId, roleId],
      );
      roleAssignmentCreated = true;
    }

    // Reactivate only after the assignment exists, so the invariant assertion
    // sees an active SUPER_ADMIN even when this is the only one.
    if (wasInactive) {
      await client.query(
        `
          UPDATE app_database.staff_profiles
          SET status = 'ACTIVE', disabled_at = NULL, disabled_reason = NULL,
              revision = revision + 1, updated_at = now()
          WHERE id = $1
        `,
        [staffProfileId],
      );
    }

    return {
      issuer,
      subject,
      userId,
      staffProfileId,
      roleAssignmentCreated,
      userCreated,
    };
  }

  private async resolveUser(
    client: PoolClient,
    issuer: string,
    subject: string,
    email?: string,
  ): Promise<{ userId: string; userCreated: boolean }> {
    const existing = await client.query<{ user_id: string }>(
      `
        SELECT user_id FROM app_database.user_auth_identities
        WHERE issuer = $1 AND subject = $2
      `,
      [issuer, subject],
    );
    if (existing.rows[0]) {
      return { userId: existing.rows[0].user_id, userCreated: false };
    }

    const normalizedEmail = email
      ? email.trim().toLowerCase()
      : null;
    const emailVerified = Boolean(email);

    const user = await client.query<{ id: string }>(
      `
        INSERT INTO app_database.users (email, normalized_email, email_verified)
        VALUES ($1, $2, $3)
        RETURNING id
      `,
      [email ?? null, normalizedEmail, emailVerified],
    );
    const userId = user.rows[0].id;

    await client.query(
      `
        INSERT INTO app_database.user_auth_identities
          (user_id, provider, issuer, subject, email_snapshot, email_verified)
        VALUES ($1, 'COGNITO', $2, $3, $4, $5)
      `,
      [userId, issuer, subject, email ?? null, emailVerified],
    );

    return { userId, userCreated: true };
  }

  private async resolveStaffProfile(
    client: PoolClient,
    userId: string,
  ): Promise<{ staffProfileId: string; wasInactive: boolean }> {
    const existing = await client.query<{ id: string; status: string }>(
      `SELECT id, status FROM app_database.staff_profiles WHERE user_id = $1`,
      [userId],
    );
    if (existing.rows[0]) {
      return {
        staffProfileId: existing.rows[0].id,
        wasInactive: existing.rows[0].status !== 'ACTIVE',
      };
    }

    const inserted = await client.query<{ id: string }>(
      `
        INSERT INTO app_database.staff_profiles (user_id, status)
        VALUES ($1, 'ACTIVE')
        RETURNING id
      `,
      [userId],
    );
    return { staffProfileId: inserted.rows[0].id, wasInactive: false };
  }

  private resolveIssuer(): string {
    const region = this.config.get<string>('COGNITO_REGION', '').trim();
    const poolId = this.config
      .get<string>('COGNITO_USER_POOL_ID', '')
      .trim();
    if (!region || !poolId) {
      throw new Error(
        'Cannot derive the Cognito issuer: set COGNITO_REGION and ' +
          'COGNITO_USER_POOL_ID, or pass the issuer explicitly.',
      );
    }
    return `https://cognito-idp.${region}.amazonaws.com/${poolId}`;
  }
}
