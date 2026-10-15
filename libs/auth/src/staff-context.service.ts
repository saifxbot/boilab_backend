import { ForbiddenException, Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { DatabaseService } from '@app/database/database.service';
import type { AuthUser } from './auth-user';

export interface StaffContext {
  userId: string;
  staffProfileId: string;
}

interface StaffRow extends QueryResultRow {
  user_id: string;
  staff_profile_id: string;
}

/**
 * Resolves a verified Cognito identity to the caller's internal ACTIVE staff
 * profile. Admin endpoints use this for ownership (created_by_staff_id) and
 * audit attribution. Coarse role gating is handled separately by RolesGuard;
 * this additionally proves an active staff profile backs the token.
 */
@Injectable()
export class StaffContextService {
  constructor(private readonly database: DatabaseService) {}

  async resolve(auth: AuthUser): Promise<StaffContext> {
    const issuer = this.stringClaim(auth.claims['iss']);
    const subject = auth.sub.trim();

    if (!issuer || !subject) {
      throw new ForbiddenException('Active staff profile required.');
    }

    const result = await this.database.query<StaffRow>(
      `
        SELECT
          u.id AS user_id,
          sp.id AS staff_profile_id
        FROM app_database.user_auth_identities AS i
        INNER JOIN app_database.users AS u
          ON u.id = i.user_id
        INNER JOIN app_database.staff_profiles AS sp
          ON sp.user_id = u.id
        WHERE i.issuer = $1
          AND i.subject = $2
          AND u.status = 'ACTIVE'
          AND u.deleted_at IS NULL
          AND sp.status = 'ACTIVE'
      `,
      [issuer, subject],
    );

    const row = result.rows[0];

    if (!row) {
      throw new ForbiddenException('Active staff profile required.');
    }

    return {
      userId: row.user_id,
      staffProfileId: row.staff_profile_id,
    };
  }

  private stringClaim(value: unknown): string | null {
    if (typeof value !== 'string') {
      return null;
    }

    const trimmed = value.trim();

    return trimmed || null;
  }
}
