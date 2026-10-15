import { randomUUID } from 'node:crypto';
import { Test, type TestingModule } from '@nestjs/testing';
import { DatabaseService } from '@app/database/database.service';
import { SuperAdminBootstrapService } from '../apps/worker/src/maintenance/super-admin-bootstrap.service';
import { WorkerModule } from '../apps/worker/src/worker.module';

process.env.REDIS_URL = '';

const ISSUER = `https://e2e-sa/${randomUUID()}`;
const SUBJECT = `e2e-sa-${randomUUID()}`;

describe('SuperAdminBootstrap (e2e)', () => {
  let moduleRef: TestingModule;
  let db: DatabaseService;
  let service: SuperAdminBootstrapService;
  let userId: string;
  let staffProfileId: string;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [WorkerModule],
    }).compile();
    db = moduleRef.get(DatabaseService);
    service = moduleRef.get(SuperAdminBootstrapService);
  });

  afterAll(async () => {
    if (db && staffProfileId) {
      await db.withTransaction(async (client) => {
        await client.query('SET LOCAL session_replication_role = replica');
        await client.query(
          'DELETE FROM app_database.role_assignments WHERE staff_profile_id = $1',
          [staffProfileId],
        );
        await client.query(
          'DELETE FROM app_database.staff_profiles WHERE id = $1',
          [staffProfileId],
        );
        await client.query(
          'DELETE FROM app_database.user_auth_identities WHERE user_id = $1',
          [userId],
        );
        await client.query('DELETE FROM app_database.users WHERE id = $1', [
          userId,
        ]);
      });
    }
    await moduleRef?.close();
  });

  it('creates the first super admin and satisfies the RBAC invariant', async () => {
    const result = await service.run(
      SUBJECT,
      'admin@example.com',
      ISSUER,
    );
    expect(result.userCreated).toBe(true);
    expect(result.roleAssignmentCreated).toBe(true);
    userId = result.userId;
    staffProfileId = result.staffProfileId;

    const check = await db.query<{ ok: boolean }>(
      `
        SELECT EXISTS (
          SELECT 1
          FROM app_database.staff_profiles sp
          JOIN app_database.users u ON u.id = sp.user_id
          JOIN app_database.role_assignments ra
            ON ra.staff_profile_id = sp.id AND ra.revoked_at IS NULL
          JOIN app_database.roles r ON r.id = ra.role_id
          WHERE sp.id = $1
            AND sp.status = 'ACTIVE'
            AND u.status = 'ACTIVE'
            AND u.deleted_at IS NULL
            AND r.key = 'SUPER_ADMIN'
            AND r.is_active = true
        ) AS ok
      `,
      [staffProfileId],
    );
    expect(check.rows[0].ok).toBe(true);
  });

  it('is idempotent on a second run', async () => {
    const result = await service.run(
      SUBJECT,
      'admin@example.com',
      ISSUER,
    );
    expect(result.userCreated).toBe(false);
    expect(result.roleAssignmentCreated).toBe(false);
    expect(result.userId).toBe(userId);
    expect(result.staffProfileId).toBe(staffProfileId);
  });
});
