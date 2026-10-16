import { ForbiddenException, Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { DatabaseService } from '@app/database/database.service';
import type { AuthUser } from './auth-user';

export interface UserContext {
  userId: string;
}

interface UserRow extends QueryResultRow {
  user_id: string;
}

/**
 * Resolves a verified Cognito identity to the caller's internal ACTIVE user
 * id — the reader-side counterpart of StaffContextService. The user is
 * provisioned on first GET /me (profile sync); this is the cheap lookup every
 * other /me endpoint uses for ownership scoping.
 *
 * - resolve(): requires an active user (for `User` endpoints).
 * - resolveOptional(): returns null for guests (for `OptionalAuth` enrichment),
 *   never throws.
 */
@Injectable()
export class UserContextService {
  constructor(private readonly database: DatabaseService) {}

  async resolve(auth: AuthUser): Promise<UserContext> {
    const context = await this.lookup(auth);
    if (!context) {
      throw new ForbiddenException('Active user account required.');
    }
    return context;
  }

  async resolveOptional(
    auth: AuthUser | undefined,
  ): Promise<UserContext | null> {
    if (!auth) {
      return null;
    }
    return this.lookup(auth);
  }

  private async lookup(auth: AuthUser): Promise<UserContext | null> {
    const issuer = this.stringClaim(auth.claims['iss']);
    const subject = auth.sub.trim();
    if (!issuer || !subject) {
      return null;
    }

    const result = await this.database.query<UserRow>(
      `
        SELECT u.id AS user_id
        FROM app_database.user_auth_identities AS i
        INNER JOIN app_database.users AS u ON u.id = i.user_id
        WHERE i.issuer = $1
          AND i.subject = $2
          AND u.status = 'ACTIVE'
          AND u.deleted_at IS NULL
      `,
      [issuer, subject],
    );
    const row = result.rows[0];
    return row ? { userId: row.user_id } : null;
  }

  private stringClaim(value: unknown): string | null {
    if (typeof value !== 'string') {
      return null;
    }
    const trimmed = value.trim();
    return trimmed || null;
  }
}
