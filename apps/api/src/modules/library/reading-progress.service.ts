import { HttpStatus, Injectable } from '@nestjs/common';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';
import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import { UserContextService } from '@app/auth/user-context.service';
import { ApiException } from '@app/common/exceptions/api.exception';
import { DatabaseService } from '@app/database/database.service';
import { BookCardService } from './book-card.service';
import type {
  ListProgressQueryDto,
  ReadingProgressDto,
  ReadingProgressItemDto,
  ReadingProgressListResponseDto,
  UpsertProgressDto,
} from './dto/reading-progress.dto';

interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<QueryResult<T>>;
}

interface ProgressRow extends QueryResultRow {
  book_id: string;
  locator: Record<string, unknown>;
  percentage: string;
  version_label: string;
  chapter_toc_id: string | null;
  locator_stale: boolean;
  last_read_at: Date | null;
  completed_at: Date | null;
  updated_at: Date;
}

@Injectable()
export class ReadingProgressService {
  constructor(
    private readonly database: DatabaseService,
    private readonly userContext: UserContextService,
    private readonly cards: BookCardService,
  ) {}

  async list(
    auth: AuthUser,
    query: ListProgressQueryDto,
  ): Promise<ReadingProgressListResponseDto> {
    const { userId } = await this.userContext.resolve(auth);

    const values: unknown[] = [userId];
    let where = `rp.user_id = $1`;
    if (query.status === 'in_progress') {
      where += ` AND rp.completed_at IS NULL`;
    } else if (query.status === 'completed') {
      where += ` AND rp.completed_at IS NOT NULL`;
    }

    const total = Number(
      (
        await this.database.query<{ total: string }>(
          `SELECT count(*)::text AS total FROM app_database.reading_progress rp WHERE ${where}`,
          values,
        )
      ).rows[0].total,
    );

    const offset = (query.page - 1) * query.limit;
    const rows = await this.database.query<ProgressRow>(
      `
        ${this.selectSql}
        WHERE ${where}
        ORDER BY rp.updated_at DESC
        LIMIT $${values.length + 1} OFFSET $${values.length + 2}
      `,
      [...values, query.limit, offset],
    );

    const cards = await this.cards.projectMany(rows.rows.map((r) => r.book_id));
    const data: ReadingProgressItemDto[] = [];
    for (const row of rows.rows) {
      const book = cards.get(row.book_id);
      if (!book) continue;
      data.push({ ...this.toDto(row), book });
    }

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

  async get(auth: AuthUser, bookId: string): Promise<ReadingProgressDto> {
    const { userId } = await this.userContext.resolve(auth);
    const row = await this.findRow(this.database, userId, bookId);
    if (!row) {
      throw new ApiException(
        ErrorCodes.NotFound,
        'No reading progress for this book.',
        HttpStatus.NOT_FOUND,
      );
    }
    return this.toDto(row);
  }

  async upsert(
    auth: AuthUser,
    bookId: string,
    dto: UpsertProgressDto,
  ): Promise<ReadingProgressDto> {
    const { userId } = await this.userContext.resolve(auth);

    return this.database.withTransaction(async (client) => {
      await this.assertPublished(client, bookId);
      const versionId = await this.resolveVersionId(client, bookId, dto.bookVersion);

      // Conflict policy: never regress to an older client update. If the stored
      // row has a newer client_updated_at, keep it (stale update ignored).
      const existing = await this.findRow(client, userId, bookId);
      if (existing) {
        const stored = await client.query<{ client_updated_at: Date }>(
          `SELECT client_updated_at FROM app_database.reading_progress WHERE user_id = $1 AND book_id = $2`,
          [userId, bookId],
        );
        const storedClient = stored.rows[0]?.client_updated_at;
        if (
          storedClient &&
          new Date(dto.clientUpdatedAt).getTime() <
            new Date(storedClient).getTime()
        ) {
          return this.toDto(existing);
        }
      }

      await client.query(
        `
          INSERT INTO app_database.reading_progress
            (user_id, book_id, book_version_id, locator, percentage,
             client_updated_at, locator_stale, last_read_at, completed_at)
          VALUES (
            $1, $2, $3, $4::jsonb, $5::numeric, $6::timestamptz, false, now(),
            CASE WHEN $5::numeric >= 100 THEN now() END
          )
          ON CONFLICT (user_id, book_id) DO UPDATE SET
            book_version_id = EXCLUDED.book_version_id,
            locator = EXCLUDED.locator,
            percentage = EXCLUDED.percentage,
            client_updated_at = EXCLUDED.client_updated_at,
            locator_stale = false,
            last_read_at = now(),
            completed_at = CASE
              WHEN EXCLUDED.percentage >= 100
                THEN COALESCE(app_database.reading_progress.completed_at, now())
              ELSE NULL
            END,
            updated_at = now()
        `,
        [
          userId,
          bookId,
          versionId,
          JSON.stringify(dto.locator),
          dto.percentage,
          dto.clientUpdatedAt,
        ],
      );

      // Track library activity: start READING (never downgrade FINISHED) and
      // stamp last_opened_at.
      await client.query(
        `
          INSERT INTO app_database.user_library (user_id, book_id, status, started_at, last_opened_at)
          VALUES ($1, $2, 'READING', now(), now())
          ON CONFLICT (user_id, book_id) DO UPDATE SET
            status = CASE WHEN app_database.user_library.status = 'FINISHED'
                          THEN 'FINISHED' ELSE 'READING' END,
            started_at = COALESCE(app_database.user_library.started_at, now()),
            last_opened_at = now(),
            updated_at = now()
        `,
        [userId, bookId],
      );

      const row = await this.findRow(client, userId, bookId);
      return this.toDto(row!);
    });
  }

  private get selectSql(): string {
    return `
      SELECT rp.book_id, rp.locator, rp.percentage, bv.version_label,
             rp.chapter_toc_id, rp.locator_stale, rp.last_read_at,
             rp.completed_at, rp.updated_at
      FROM app_database.reading_progress rp
      JOIN app_database.book_versions bv ON bv.id = rp.book_version_id
    `;
  }

  private async findRow(
    executor: Queryable,
    userId: string,
    bookId: string,
  ): Promise<ProgressRow | null> {
    const result = await executor.query<ProgressRow>(
      `${this.selectSql} WHERE rp.user_id = $1 AND rp.book_id = $2`,
      [userId, bookId],
    );
    return result.rows[0] ?? null;
  }

  private async resolveVersionId(
    client: PoolClient,
    bookId: string,
    versionLabel: string,
  ): Promise<string> {
    const result = await client.query<{ id: string }>(
      `SELECT id FROM app_database.book_versions WHERE book_id = $1 AND version_label = $2`,
      [bookId, versionLabel],
    );
    const id = result.rows[0]?.id;
    if (!id) {
      throw new ApiException(
        ErrorCodes.ValidationFailed,
        'Unknown book version for this book.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    return id;
  }

  private async assertPublished(
    client: PoolClient,
    bookId: string,
  ): Promise<void> {
    const result = await client.query(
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

  private toDto(row: ProgressRow): ReadingProgressDto {
    return {
      bookId: row.book_id,
      locator: row.locator,
      percentage: Number(row.percentage),
      bookVersion: row.version_label,
      chapterTocId: row.chapter_toc_id,
      locatorStale: row.locator_stale,
      lastReadAt: row.last_read_at ? row.last_read_at.toISOString() : null,
      completedAt: row.completed_at ? row.completed_at.toISOString() : null,
      updatedAt: row.updated_at.toISOString(),
    };
  }
}
