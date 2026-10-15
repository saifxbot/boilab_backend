import type { ConfigService } from '@nestjs/config';
import type { PoolClient } from 'pg';
import type { DatabaseService } from '@app/database/database.service';
import { SuperAdminBootstrapService } from './super-admin-bootstrap.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };
type QueryFn = (
  text: string,
  values?: unknown[],
) => Promise<QueryResultLike>;

interface Options {
  identityExists?: boolean;
  staffExists?: boolean;
  staffStatus?: string;
  assignmentExists?: boolean;
  region?: string;
  poolId?: string;
}

function makeService(options: Options = {}) {
  const clientQuery = jest.fn<ReturnType<QueryFn>, Parameters<QueryFn>>(
    (sql: string) => {
      if (/SELECT id FROM app_database\.roles/.test(sql)) {
        return Promise.resolve({ rows: [{ id: 'role1' }], rowCount: 1 });
      }
      if (/FROM app_database\.user_auth_identities\s+WHERE issuer/.test(sql)) {
        return Promise.resolve({
          rows: options.identityExists ? [{ user_id: 'u1' }] : [],
          rowCount: options.identityExists ? 1 : 0,
        });
      }
      if (/INSERT INTO app_database\.users/.test(sql)) {
        return Promise.resolve({ rows: [{ id: 'u1' }], rowCount: 1 });
      }
      if (/FROM app_database\.staff_profiles WHERE user_id/.test(sql)) {
        return Promise.resolve({
          rows: options.staffExists
            ? [{ id: 'sp1', status: options.staffStatus ?? 'ACTIVE' }]
            : [],
          rowCount: options.staffExists ? 1 : 0,
        });
      }
      if (/INSERT INTO app_database\.staff_profiles/.test(sql)) {
        return Promise.resolve({ rows: [{ id: 'sp1' }], rowCount: 1 });
      }
      if (/SELECT 1 FROM app_database\.role_assignments/.test(sql)) {
        return Promise.resolve({
          rows: options.assignmentExists ? [{}] : [],
          rowCount: options.assignmentExists ? 1 : 0,
        });
      }
      return Promise.resolve({ rows: [], rowCount: 0 });
    },
  );
  const client = { query: clientQuery } as unknown as PoolClient;

  const database = {
    withTransaction: jest.fn(
      (op: (c: PoolClient) => Promise<unknown>) => op(client),
    ),
  } as unknown as DatabaseService;

  const config = {
    get: (key: string, fallback?: unknown) => {
      if (key === 'COGNITO_REGION') return options.region ?? '';
      if (key === 'COGNITO_USER_POOL_ID') return options.poolId ?? '';
      return fallback;
    },
  } as unknown as ConfigService;

  return { service: new SuperAdminBootstrapService(database, config), clientQuery };
}

describe('SuperAdminBootstrapService', () => {
  it('creates user, staff profile and SUPER_ADMIN assignment on first run', async () => {
    const { service } = makeService();
    const result = await service.run('sub-1', 'a@example.com', 'https://iss');
    expect(result).toMatchObject({
      userId: 'u1',
      staffProfileId: 'sp1',
      userCreated: true,
      roleAssignmentCreated: true,
      issuer: 'https://iss',
    });
  });

  it('is idempotent when everything already exists', async () => {
    const { service } = makeService({
      identityExists: true,
      staffExists: true,
      assignmentExists: true,
    });
    const result = await service.run('sub-1', undefined, 'https://iss');
    expect(result.userCreated).toBe(false);
    expect(result.roleAssignmentCreated).toBe(false);
  });

  it('derives the issuer from Cognito config when not provided', async () => {
    const { service } = makeService({
      region: 'eu-north-1',
      poolId: 'pool-123',
    });
    const result = await service.run('sub-1');
    expect(result.issuer).toBe(
      'https://cognito-idp.eu-north-1.amazonaws.com/pool-123',
    );
  });

  it('throws when the issuer cannot be derived', async () => {
    const { service } = makeService();
    await expect(service.run('sub-1')).rejects.toThrow(/issuer/);
  });

  it('throws when the subject is empty', async () => {
    const { service } = makeService();
    await expect(service.run('   ', undefined, 'https://iss')).rejects.toThrow(
      /subject/,
    );
  });
});
