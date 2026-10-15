import type { DatabaseService } from '@app/database/database.service';
import { AdminDashboardService } from './admin-dashboard.service';

type QueryResultLike = { rows: unknown[]; rowCount: number };

function makeHarness() {
  const query = jest.fn((sql: string): Promise<QueryResultLike> => {
    if (/FROM app_database\.books/.test(sql)) {
      return Promise.resolve({
        rows: [
          { status: 'PUBLISHED', count: '3' },
          { status: 'DRAFT', count: '2' },
        ],
        rowCount: 2,
      });
    }
    if (/FROM app_database\.feedback/.test(sql)) {
      return Promise.resolve({
        rows: [
          { status: 'SUBMITTED', count: '4' },
          { status: 'UNDER_REVIEW', count: '1' },
          { status: 'RESOLVED', count: '5' },
        ],
        rowCount: 3,
      });
    }
    if (/FROM app_database\.processing_jobs/.test(sql)) {
      return Promise.resolve({
        rows: [
          { status: 'QUEUED', count: '2' },
          { status: 'RUNNING', count: '1' },
          { status: 'FAILED', count: '1' },
        ],
        rowCount: 3,
      });
    }
    if (/FROM app_database\.users/.test(sql)) {
      return Promise.resolve({
        rows: [
          { total: '10', active: '8', suspended: '1', new_last7: '3' },
        ],
        rowCount: 1,
      });
    }
    return Promise.resolve({ rows: [], rowCount: 0 });
  });
  const database = { query } as unknown as DatabaseService;
  return { service: new AdminDashboardService(database) };
}

describe('AdminDashboardService', () => {
  it('aggregates books/feedback/users/jobs into an overview', async () => {
    const { service } = makeHarness();
    const result = await service.getOverview();

    expect(result.books.total).toBe(5);
    expect(result.books.byStatus.PUBLISHED).toBe(3);
    expect(result.books.byStatus.ARCHIVED).toBe(0); // zero-filled

    expect(result.feedback.total).toBe(10);
    expect(result.feedback.openQueue).toBe(5); // SUBMITTED + UNDER_REVIEW

    expect(result.jobs.active).toBe(3); // QUEUED + RUNNING + RETRY_SCHEDULED
    expect(result.jobs.failed).toBe(1);

    expect(result.users).toEqual({
      total: 10,
      active: 8,
      suspended: 1,
      newLast7Days: 3,
    });

    expect(typeof result.generatedAt).toBe('string');
  });
});
