import type { PoolClient } from 'pg';
import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import type { StaffContextService } from '@app/auth/staff-context.service';
import type { AuditService } from '@app/audit/audit.service';
import type { DatabaseService } from '@app/database/database.service';
import { AdminFeedbackService } from './admin-feedback.service';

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

const DETAIL = {
  id: 'f1',
  status: 'ACCEPTED',
  book_id: 'b1',
  book_version_id: 'v1',
  category_id: 'c1',
  user_id: 'u1',
  selected_text: 'teh',
  comment: 'typo',
  submitted_at: new Date('2026-01-01T00:00:00Z'),
  revision: 2,
  locator: { cfi: '/6/4' },
  suggested_correction: 'the',
  resolution_note: null,
  fixed_in_version_id: null,
  resolved_at: null,
  updated_at: new Date('2026-01-02T00:00:00Z'),
  history: [],
};

interface Options {
  current?: string | null;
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

  const historyInserts = { count: 0 };

  const clientQuery = jest.fn<ReturnType<QueryFn>, Parameters<QueryFn>>(
    (sql: string) => {
      if (/SELECT status FROM app_database\.feedback WHERE id/.test(sql)) {
        const current = options.current ?? null;
        return Promise.resolve({
          rows: current === null ? [] : [{ status: current }],
          rowCount: current === null ? 0 : 1,
        });
      }
      if (/INSERT INTO app_database\.feedback_status_history/.test(sql)) {
        historyInserts.count += 1;
        return Promise.resolve({ rows: [], rowCount: 1 });
      }
      return Promise.resolve({ rows: [], rowCount: 0 });
    },
  );
  const client = { query: clientQuery } as unknown as PoolClient;

  const poolQuery = jest.fn<ReturnType<QueryFn>, Parameters<QueryFn>>(
    (sql: string) => {
      if (/count\(\*\)/.test(sql)) {
        return Promise.resolve({ rows: [{ total: '1' }], rowCount: 1 });
      }
      if (/FROM app_database\.feedback f/.test(sql)) {
        return Promise.resolve({ rows: [DETAIL], rowCount: 1 });
      }
      return Promise.resolve({ rows: [DETAIL], rowCount: 1 });
    },
  );

  const withTransaction = jest.fn(
    (op: (c: PoolClient) => Promise<unknown>) => op(client),
  );
  const database = {
    query: poolQuery,
    withTransaction,
  } as unknown as DatabaseService;

  const service = new AdminFeedbackService(database, audit, staffContext);
  return { service, auditRecord, historyInserts };
}

describe('AdminFeedbackService', () => {
  it('accepts submitted feedback, writing history and audit', async () => {
    const { service, auditRecord, historyInserts } = makeHarness({
      current: 'SUBMITTED',
    });
    await service.accept(AUTH, 'f1', { note: 'valid' }, 'req');
    expect(historyInserts.count).toBe(1);
    expect(auditRecord).toHaveBeenCalledTimes(1);
  });

  it('resolves accepted feedback', async () => {
    const { service, historyInserts } = makeHarness({ current: 'ACCEPTED' });
    await service.resolve(AUTH, 'f1', { resolutionNote: 'done' }, 'req');
    expect(historyInserts.count).toBe(1);
  });

  it('is idempotent when already in the target state', async () => {
    const { service, auditRecord, historyInserts } = makeHarness({
      current: 'ACCEPTED',
    });
    await service.accept(AUTH, 'f1', {}, 'req');
    expect(historyInserts.count).toBe(0);
    expect(auditRecord).not.toHaveBeenCalled();
  });

  it('rejects an invalid transition with 409', async () => {
    const { service } = makeHarness({ current: 'RESOLVED' });
    await expect(
      service.accept(AUTH, 'f1', {}, 'req'),
    ).rejects.toMatchObject({ code: ErrorCodes.Conflict });
  });

  it('returns 404 for a missing feedback item', async () => {
    const { service } = makeHarness({ current: null });
    await expect(
      service.reject(AUTH, 'missing', {}, 'req'),
    ).rejects.toMatchObject({ code: ErrorCodes.NotFound });
  });

  it('lists feedback with a page envelope', async () => {
    const { service } = makeHarness();
    const result = await service.list({ page: 1, limit: 20, sort: 'newest' });
    expect(result.page.total).toBe(1);
    expect(result.data[0].id).toBe('f1');
  });
});
