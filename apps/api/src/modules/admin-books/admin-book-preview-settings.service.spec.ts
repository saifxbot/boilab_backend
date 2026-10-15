import type { PoolClient } from 'pg';
import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import type { StaffContextService } from '@app/auth/staff-context.service';
import type { AuditService } from '@app/audit/audit.service';
import type { DatabaseService } from '@app/database/database.service';
import { AdminBookPreviewSettingsService } from './admin-book-preview-settings.service';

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

const ROW = {
  enabled: true,
  mode: 'PERCENTAGE',
  percentage: '20.00',
  range_start_locator: null,
  range_end_locator: null,
  sample_file_id: null,
  book_version_id: null,
  needs_revalidation: true,
  last_validated_at: null,
  revision: 1,
};

interface Options {
  bookExists?: boolean;
  existing?: { revision: number } | null;
  settingsRow?: typeof ROW | null;
}

function makeHarness(options: Options = {}) {
  const auditRecord = jest
    .fn<Promise<void>, unknown[]>()
    .mockResolvedValue(undefined);
  const audit = { record: auditRecord } as unknown as AuditService;
  const staffContext = {
    resolve: jest
      .fn()
      .mockResolvedValue({ userId: 'u0', staffProfileId: 'sp1' }),
  } as unknown as StaffContextService;
  const bookExists = options.bookExists !== false;

  const clientQuery = jest.fn<ReturnType<QueryFn>, Parameters<QueryFn>>(
    (sql: string) => {
      if (/SELECT 1 FROM app_database\.books/.test(sql)) {
        return Promise.resolve({ rows: bookExists ? [{}] : [], rowCount: bookExists ? 1 : 0 });
      }
      if (/SELECT revision FROM app_database\.preview_settings/.test(sql)) {
        const e = options.existing ?? null;
        return Promise.resolve({ rows: e ? [e] : [], rowCount: e ? 1 : 0 });
      }
      if (/UPDATE app_database\.preview_settings/.test(sql)) {
        return Promise.resolve({ rows: [{ ...ROW, revision: 2 }], rowCount: 1 });
      }
      if (/INSERT INTO app_database\.preview_settings/.test(sql)) {
        return Promise.resolve({ rows: [ROW], rowCount: 1 });
      }
      return Promise.resolve({ rows: [], rowCount: 0 });
    },
  );
  const client = { query: clientQuery } as unknown as PoolClient;

  const poolQuery = jest.fn<ReturnType<QueryFn>, Parameters<QueryFn>>(
    (sql: string) => {
      if (/SELECT 1 FROM app_database\.books/.test(sql)) {
        return Promise.resolve({ rows: bookExists ? [{}] : [], rowCount: bookExists ? 1 : 0 });
      }
      if (/FROM app_database\.preview_settings WHERE book_id/.test(sql)) {
        const r = options.settingsRow ?? null;
        return Promise.resolve({ rows: r ? [r] : [], rowCount: r ? 1 : 0 });
      }
      return Promise.resolve({ rows: [], rowCount: 0 });
    },
  );

  const withTransaction = jest.fn(
    (op: (c: PoolClient) => Promise<unknown>) => op(client),
  );
  const database = {
    query: poolQuery,
    withTransaction,
  } as unknown as DatabaseService;

  const service = new AdminBookPreviewSettingsService(
    database,
    audit,
    staffContext,
  );
  return { service, auditRecord };
}

describe('AdminBookPreviewSettingsService', () => {
  it('returns defaults when no settings exist', async () => {
    const { service } = makeHarness({ settingsRow: null });
    const result = await service.get('b1');
    expect(result.configured).toBe(false);
    expect(result.revision).toBe(0);
  });

  it('returns configured settings when present', async () => {
    const { service } = makeHarness({ settingsRow: ROW });
    const result = await service.get('b1');
    expect(result.configured).toBe(true);
    expect(result.percentage).toBe(20);
  });

  it('returns 404 when the book is missing (get)', async () => {
    const { service } = makeHarness({ bookExists: false });
    await expect(service.get('missing')).rejects.toMatchObject({
      code: ErrorCodes.NotFound,
    });
  });

  it('creates settings when none exist and records audit', async () => {
    const { service, auditRecord } = makeHarness({ existing: null });
    const result = await service.upsert(
      AUTH,
      'b1',
      { enabled: true, mode: 'PERCENTAGE', percentage: 20 },
      undefined,
      'req',
    );
    expect(result.configured).toBe(true);
    expect(result.needsRevalidation).toBe(true);
    expect(auditRecord).toHaveBeenCalledTimes(1);
  });

  it('rejects PERCENTAGE mode without percentage (422)', async () => {
    const { service } = makeHarness({ existing: null });
    await expect(
      service.upsert(AUTH, 'b1', { enabled: true, mode: 'PERCENTAGE' }, undefined, 'req'),
    ).rejects.toMatchObject({ code: ErrorCodes.ValidationFailed });
  });

  it('rejects RANGE mode without locators (422)', async () => {
    const { service } = makeHarness({ existing: null });
    await expect(
      service.upsert(AUTH, 'b1', { enabled: true, mode: 'RANGE' }, undefined, 'req'),
    ).rejects.toMatchObject({ code: ErrorCodes.ValidationFailed });
  });

  it('requires If-Match to update existing settings (428)', async () => {
    const { service } = makeHarness({ existing: { revision: 1 } });
    await expect(
      service.upsert(
        AUTH,
        'b1',
        { enabled: false, mode: 'PERCENTAGE', percentage: 10 },
        undefined,
        'req',
      ),
    ).rejects.toMatchObject({ code: ErrorCodes.PreconditionRequired });
  });

  it('rejects a stale If-Match on update (412)', async () => {
    const { service } = makeHarness({ existing: { revision: 5 } });
    await expect(
      service.upsert(
        AUTH,
        'b1',
        { enabled: false, mode: 'PERCENTAGE', percentage: 10 },
        '"1"',
        'req',
      ),
    ).rejects.toMatchObject({ code: ErrorCodes.StaleResourceVersion });
  });

  it('updates existing settings with a correct If-Match', async () => {
    const { service } = makeHarness({ existing: { revision: 1 } });
    const result = await service.upsert(
      AUTH,
      'b1',
      { enabled: false, mode: 'PERCENTAGE', percentage: 10 },
      '"1"',
      'req',
    );
    expect(result.revision).toBe(2);
  });
});
