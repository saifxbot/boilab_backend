import type { PoolClient } from 'pg';
import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import type { StaffContextService } from '@app/auth/staff-context.service';
import type { AuditService } from '@app/audit/audit.service';
import type { DatabaseService } from '@app/database/database.service';
import type { StorageService } from '@app/storage/storage.service';
import { AdminBookVersionsService } from './admin-book-versions.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };
type QueryFn = (
  text: string,
  values?: unknown[],
) => Promise<QueryResultLike>;

const AUTH = {
  sub: 's',
  groups: ['EDITOR'],
  tokenUse: 'access',
  claims: { iss: 'iss' },
} as AuthUser;

interface Options {
  bookExists?: boolean;
  sourceUploadId?: string | null;
  versionMissing?: boolean;
  insertError?: { code: string };
}

function makeService(options: Options = {}) {
  const audit = {
    record: jest.fn<Promise<void>, unknown[]>().mockResolvedValue(undefined),
  } as unknown as AuditService;
  const staffContext = {
    resolve: jest
      .fn()
      .mockResolvedValue({ userId: 'u1', staffProfileId: 'sp1' }),
  } as unknown as StaffContextService;
  const storage = {
    createProtectedContentUrl: jest.fn(),
  } as unknown as StorageService;

  const clientQuery = jest.fn<ReturnType<QueryFn>, Parameters<QueryFn>>(
    (sql: string) => {
      if (/INSERT INTO app_database\.book_versions/.test(sql)) {
        if (options.insertError) {
          return Promise.reject(
            Object.assign(new Error('pg'), options.insertError),
          );
        }
        return Promise.resolve({
          rows: [
            {
              id: 'v1',
              version_label: '1.0',
              status: 'DRAFT',
              validation_state: 'PENDING',
            },
          ],
          rowCount: 1,
        });
      }
      if (/INSERT INTO app_database\.processing_jobs/.test(sql)) {
        return Promise.resolve({ rows: [{ id: 'job1' }], rowCount: 1 });
      }
      return Promise.resolve({ rows: [], rowCount: 0 });
    },
  );
  const client = { query: clientQuery } as unknown as PoolClient;

  const poolQuery = jest.fn<ReturnType<QueryFn>, Parameters<QueryFn>>(
    (sql: string) => {
      if (/SELECT EXISTS/.test(sql)) {
        return Promise.resolve({
          rows: [{ exists: options.bookExists ?? true }],
          rowCount: 1,
        });
      }
      if (/SELECT source_upload_id/.test(sql)) {
        if (options.versionMissing) {
          return Promise.resolve({ rows: [], rowCount: 0 });
        }
        const source =
          options.sourceUploadId === undefined
            ? 'up1'
            : options.sourceUploadId;
        return Promise.resolve({
          rows: [{ source_upload_id: source }],
          rowCount: 1,
        });
      }
      if (/FROM app_database\.book_versions\s+WHERE id/.test(sql)) {
        return Promise.resolve({ rows: [], rowCount: 0 });
      }
      return Promise.resolve({ rows: [], rowCount: 0 });
    },
  );

  const database = {
    query: poolQuery,
    withTransaction: jest.fn(
      (op: (c: PoolClient) => Promise<unknown>) => op(client),
    ),
  } as unknown as DatabaseService;

  return new AdminBookVersionsService(
    database,
    audit,
    staffContext,
    storage,
  );
}

describe('AdminBookVersionsService', () => {
  it('creates a DRAFT version', async () => {
    const service = makeService();
    const result = await service.createVersion(
      AUTH,
      'b1',
      { versionLabel: '1.0' },
      'req',
    );
    expect(result).toMatchObject({
      id: 'v1',
      status: 'DRAFT',
      validationState: 'PENDING',
    });
  });

  it('maps a duplicate label to 409', async () => {
    const service = makeService({ insertError: { code: '23505' } });
    await expect(
      service.createVersion(AUTH, 'b1', { versionLabel: '1.0' }, 'req'),
    ).rejects.toMatchObject({ code: ErrorCodes.Conflict });
  });

  it('404s when creating a version for a missing book', async () => {
    const service = makeService({ bookExists: false });
    await expect(
      service.createVersion(AUTH, 'missing', { versionLabel: '1.0' }, 'req'),
    ).rejects.toMatchObject({ code: ErrorCodes.NotFound });
  });

  it('422s validation when the version has no source upload', async () => {
    const service = makeService({ sourceUploadId: null });
    await expect(
      service.triggerValidation(AUTH, 'b1', 'v1', 'req'),
    ).rejects.toMatchObject({ code: ErrorCodes.ValidationFailed });
  });

  it('404s validation when the version is missing', async () => {
    const service = makeService({ versionMissing: true });
    await expect(
      service.triggerValidation(AUTH, 'b1', 'missing', 'req'),
    ).rejects.toMatchObject({ code: ErrorCodes.NotFound });
  });

  it('404s getVersion when missing', async () => {
    const service = makeService();
    await expect(
      service.getVersion(AUTH, 'b1', 'missing'),
    ).rejects.toMatchObject({ code: ErrorCodes.NotFound });
  });
});
