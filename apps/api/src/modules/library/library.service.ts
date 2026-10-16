import { HttpStatus, Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import { UserContextService } from '@app/auth/user-context.service';
import { ApiException } from '@app/common/exceptions/api.exception';
import { DatabaseService } from '@app/database/database.service';
import { BookCardService } from './book-card.service';
import type {
  LibraryItemDto,
  LibraryListResponseDto,
  LibrarySummaryDto,
  LibraryStatus,
  ListLibraryQueryDto,
} from './dto/library.dto';

interface LibraryRow extends QueryResultRow {
  book_id: string;
  status: string;
  saved_at: Date;
  started_at: Date | null;
  finished_at: Date | null;
  last_opened_at: Date | null;
  percentage: string | null;
  last_read_at: Date | null;
}

const SORT_SQL: Record<string, string> = {
  recent: 'ul.updated_at DESC',
  opened: 'ul.last_opened_at DESC NULLS LAST, ul.updated_at DESC',
  title: 'b.title_normalized ASC',
};

@Injectable()
export class LibraryService {
  constructor(
    private readonly database: DatabaseService,
    private readonly userContext: UserContextService,
    private readonly cards: BookCardService,
  ) {}

  async list(
    auth: AuthUser,
    query: ListLibraryQueryDto,
  ): Promise<LibraryListResponseDto> {
    const { userId } = await this.userContext.resolve(auth);

    const values: unknown[] = [userId];
    let where = `ul.user_id = $1`;
    if (query.status) {
      values.push(query.status);
      where += ` AND ul.status = $${values.length}`;
    }

    const total = Number(
      (
        await this.database.query<{ total: string }>(
          `SELECT count(*)::text AS total FROM app_database.user_library ul WHERE ${where}`,
          values,
        )
      ).rows[0].total,
    );

    const offset = (query.page - 1) * query.limit;
    const rows = await this.database.query<LibraryRow>(
      `
        SELECT ul.book_id, ul.status, ul.saved_at, ul.started_at, ul.finished_at,
               ul.last_opened_at, rp.percentage, rp.last_read_at
        FROM app_database.user_library ul
        JOIN app_database.books b ON b.id = ul.book_id
        LEFT JOIN app_database.reading_progress rp
          ON rp.user_id = ul.user_id AND rp.book_id = ul.book_id
        WHERE ${where}
        ORDER BY ${SORT_SQL[query.sort]}
        LIMIT $${values.length + 1} OFFSET $${values.length + 2}
      `,
      [...values, query.limit, offset],
    );

    const data = await this.toItems(rows.rows);
    return {
      data,
      page: {
        number: query.page,
        limit: query.limit,
        total,
        hasNext: offset + rows.rows.length < total,
      },
    };
  }

  async summary(auth: AuthUser): Promise<LibrarySummaryDto> {
    const { userId } = await this.userContext.resolve(auth);

    const countsResult = await this.database.query<{
      status: string;
      count: string;
    }>(
      `
        SELECT status, count(*)::text AS count
        FROM app_database.user_library
        WHERE user_id = $1
        GROUP BY status
      `,
      [userId],
    );
    const counts = { saved: 0, reading: 0, finished: 0, total: 0 };
    for (const row of countsResult.rows) {
      const n = Number(row.count);
      counts.total += n;
      if (row.status === 'SAVED') counts.saved = n;
      else if (row.status === 'READING') counts.reading = n;
      else if (row.status === 'FINISHED') counts.finished = n;
    }

    const recentRows = await this.database.query<LibraryRow>(
      `
        SELECT ul.book_id, ul.status, ul.saved_at, ul.started_at, ul.finished_at,
               ul.last_opened_at, rp.percentage, rp.last_read_at
        FROM app_database.user_library ul
        LEFT JOIN app_database.reading_progress rp
          ON rp.user_id = ul.user_id AND rp.book_id = ul.book_id
        WHERE ul.user_id = $1
        ORDER BY ul.last_opened_at DESC NULLS LAST, ul.updated_at DESC
        LIMIT 10
      `,
      [userId],
    );

    return { counts, recent: await this.toItems(recentRows.rows) };
  }

  async setStatus(
    auth: AuthUser,
    bookId: string,
    status: LibraryStatus,
  ): Promise<LibraryItemDto> {
    const { userId } = await this.userContext.resolve(auth);
    await this.assertPublished(bookId);

    await this.database.query(
      `
        INSERT INTO app_database.user_library (user_id, book_id, status, started_at, finished_at)
        VALUES (
          $1, $2, $3::text,
          CASE WHEN $3::text IN ('READING','FINISHED') THEN now() END,
          CASE WHEN $3::text = 'FINISHED' THEN now() END
        )
        ON CONFLICT (user_id, book_id) DO UPDATE SET
          status = EXCLUDED.status,
          started_at = COALESCE(
            app_database.user_library.started_at,
            CASE WHEN EXCLUDED.status IN ('READING','FINISHED') THEN now() END
          ),
          finished_at = CASE
            WHEN EXCLUDED.status = 'FINISHED'
              THEN COALESCE(app_database.user_library.finished_at, now())
            ELSE app_database.user_library.finished_at
          END,
          updated_at = now()
      `,
      [userId, bookId, status],
    );

    const item = await this.findItem(userId, bookId);
    if (!item) {
      throw new ApiException(
        ErrorCodes.InternalError,
        'Library item could not be read back.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    return item;
  }

  async remove(auth: AuthUser, bookId: string): Promise<void> {
    const { userId } = await this.userContext.resolve(auth);
    // Idempotent; does not cascade into progress/annotations (schema rule).
    await this.database.query(
      `DELETE FROM app_database.user_library WHERE user_id = $1 AND book_id = $2`,
      [userId, bookId],
    );
  }

  private async findItem(
    userId: string,
    bookId: string,
  ): Promise<LibraryItemDto | null> {
    const rows = await this.database.query<LibraryRow>(
      `
        SELECT ul.book_id, ul.status, ul.saved_at, ul.started_at, ul.finished_at,
               ul.last_opened_at, rp.percentage, rp.last_read_at
        FROM app_database.user_library ul
        LEFT JOIN app_database.reading_progress rp
          ON rp.user_id = ul.user_id AND rp.book_id = ul.book_id
        WHERE ul.user_id = $1 AND ul.book_id = $2
      `,
      [userId, bookId],
    );
    const items = await this.toItems(rows.rows);
    return items[0] ?? null;
  }

  private async toItems(rows: LibraryRow[]): Promise<LibraryItemDto[]> {
    const cards = await this.cards.projectMany(rows.map((r) => r.book_id));
    const items: LibraryItemDto[] = [];
    for (const row of rows) {
      const book = cards.get(row.book_id);
      if (!book) continue;
      const hasProgress = row.percentage !== null || row.last_read_at !== null;
      items.push({
        book,
        status: row.status,
        savedAt: row.saved_at.toISOString(),
        startedAt: row.started_at ? row.started_at.toISOString() : null,
        finishedAt: row.finished_at ? row.finished_at.toISOString() : null,
        lastOpenedAt: row.last_opened_at
          ? row.last_opened_at.toISOString()
          : null,
        progress: hasProgress
          ? {
              percentage:
                row.percentage !== null ? Number(row.percentage) : null,
              lastReadAt: row.last_read_at
                ? row.last_read_at.toISOString()
                : null,
            }
          : null,
      });
    }
    return items;
  }

  private async assertPublished(bookId: string): Promise<void> {
    const result = await this.database.query(
      `SELECT 1 FROM app_database.books WHERE id = $1 AND status = 'PUBLISHED'`,
      [bookId],
    );
    if (result.rowCount === 0) {
      throw new ApiException(
        ErrorCodes.NotFound,
        'Book not found.',
        HttpStatus.NOT_FOUND,
      );
    }
  }
}
