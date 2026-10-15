import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@app/database/database.service';
import type { AdminDashboardDto } from './dto/dashboard-response.dto';

interface StatusCountRow {
  status: string;
  count: string;
}

interface UsersStatsRow {
  total: string;
  active: string;
  suspended: string;
  new_last7: string;
}

const BOOK_STATUSES = [
  'DRAFT',
  'IN_REVIEW',
  'CHANGES_REQUESTED',
  'APPROVED',
  'PUBLISHED',
  'UNPUBLISHED',
  'ARCHIVED',
];
const FEEDBACK_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ACCEPTED',
  'REJECTED',
  'FIXED',
  'RESOLVED',
  'WITHDRAWN',
];
const JOB_STATUSES = [
  'QUEUED',
  'RUNNING',
  'SUCCEEDED',
  'FAILED',
  'RETRY_SCHEDULED',
  'CANCELLED',
];

@Injectable()
export class AdminDashboardService {
  constructor(private readonly database: DatabaseService) {}

  async getOverview(): Promise<AdminDashboardDto> {
    const [books, feedback, jobs, users] = await Promise.all([
      this.statusCounts('books', BOOK_STATUSES),
      this.statusCounts('feedback', FEEDBACK_STATUSES),
      this.statusCounts('processing_jobs', JOB_STATUSES),
      this.userStats(),
    ]);

    return {
      generatedAt: new Date().toISOString(),
      books: {
        total: this.sum(books),
        byStatus: books,
      },
      feedback: {
        total: this.sum(feedback),
        openQueue: feedback.SUBMITTED + feedback.UNDER_REVIEW,
        byStatus: feedback,
      },
      users,
      jobs: {
        total: this.sum(jobs),
        active: jobs.QUEUED + jobs.RUNNING + jobs.RETRY_SCHEDULED,
        failed: jobs.FAILED,
        byStatus: jobs,
      },
    };
  }

  private async statusCounts(
    table: 'books' | 'feedback' | 'processing_jobs',
    known: string[],
  ): Promise<Record<string, number>> {
    const result = await this.database.query<StatusCountRow>(
      `SELECT status, count(*)::text AS count
       FROM app_database.${table}
       GROUP BY status`,
    );
    const counts: Record<string, number> = {};
    for (const status of known) {
      counts[status] = 0;
    }
    for (const row of result.rows) {
      counts[row.status] = Number(row.count);
    }
    return counts;
  }

  private async userStats(): Promise<AdminDashboardDto['users']> {
    const result = await this.database.query<UsersStatsRow>(
      `
        SELECT
          count(*) FILTER (WHERE deleted_at IS NULL)::text AS total,
          count(*) FILTER (WHERE status = 'ACTIVE' AND deleted_at IS NULL)::text AS active,
          count(*) FILTER (WHERE status = 'SUSPENDED' AND deleted_at IS NULL)::text AS suspended,
          count(*) FILTER (
            WHERE deleted_at IS NULL AND created_at >= now() - interval '7 days'
          )::text AS new_last7
        FROM app_database.users
      `,
    );
    const row = result.rows[0];
    return {
      total: Number(row.total),
      active: Number(row.active),
      suspended: Number(row.suspended),
      newLast7Days: Number(row.new_last7),
    };
  }

  private sum(counts: Record<string, number>): number {
    return Object.values(counts).reduce((acc, n) => acc + n, 0);
  }
}
