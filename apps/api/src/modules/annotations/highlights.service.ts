import { Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import type { AuthUser } from '@app/auth/auth-user';
import { UserContextService } from '@app/auth/user-context.service';
import { DatabaseService } from '@app/database/database.service';
import { AnnotationSupportService } from './annotation-support.service';
import { locatorHash } from './locator-hash.util';
import type {
  CreateHighlightDto,
  HighlightDto,
  HighlightListResponseDto,
  ListAnnotationsQueryDto,
  UpdateHighlightDto,
} from './dto/annotations.dto';

interface HighlightRow extends QueryResultRow {
  id: string;
  book_id: string;
  book_version_id: string;
  locator: Record<string, unknown>;
  selected_text: string;
  style: string | null;
  locator_stale: boolean;
  revision: number;
  created_at: Date;
  updated_at: Date;
}

const COLUMNS = `id, book_id, book_version_id, locator, selected_text, style,
  locator_stale, revision, created_at, updated_at`;

@Injectable()
export class HighlightsService {
  constructor(
    private readonly database: DatabaseService,
    private readonly userContext: UserContextService,
    private readonly support: AnnotationSupportService,
  ) {}

  async list(
    auth: AuthUser,
    bookId: string,
    query: ListAnnotationsQueryDto,
  ): Promise<HighlightListResponseDto> {
    const { userId } = await this.userContext.resolve(auth);

    const total = Number(
      (
        await this.database.query<{ total: string }>(
          `SELECT count(*)::text AS total FROM app_database.highlights
             WHERE user_id = $1 AND book_id = $2 AND deleted_at IS NULL`,
          [userId, bookId],
        )
      ).rows[0].total,
    );

    const offset = (query.page - 1) * query.limit;
    const rows = await this.database.query<HighlightRow>(
      `
        SELECT ${COLUMNS} FROM app_database.highlights
        WHERE user_id = $1 AND book_id = $2 AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT $3 OFFSET $4
      `,
      [userId, bookId, query.limit, offset],
    );

    return {
      data: rows.rows.map((row) => this.toDto(row)),
      page: {
        number: query.page,
        limit: query.limit,
        total,
        hasNext: offset + rows.rows.length < total,
      },
    };
  }

  async create(
    auth: AuthUser,
    bookId: string,
    dto: CreateHighlightDto,
  ): Promise<HighlightDto> {
    const { userId } = await this.userContext.resolve(auth);
    const versionId = await this.support.resolveActiveVersionId(bookId);
    const hash = locatorHash(dto.locator);

    const inserted = await this.database.query<HighlightRow>(
      `
        INSERT INTO app_database.highlights
          (user_id, book_id, book_version_id, locator, selected_text, style, locator_hash)
        VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)
        ON CONFLICT (user_id, book_version_id, locator_hash)
          WHERE deleted_at IS NULL
        DO NOTHING
        RETURNING ${COLUMNS}
      `,
      [
        userId,
        bookId,
        versionId,
        JSON.stringify(dto.locator),
        dto.selectedText,
        dto.style ?? null,
        hash,
      ],
    );

    if (inserted.rows[0]) {
      return this.toDto(inserted.rows[0]);
    }

    const existing = await this.database.query<HighlightRow>(
      `
        SELECT ${COLUMNS} FROM app_database.highlights
        WHERE user_id = $1 AND book_version_id = $2 AND locator_hash = $3
          AND deleted_at IS NULL
      `,
      [userId, versionId, hash],
    );
    return this.toDto(existing.rows[0]);
  }

  async update(
    auth: AuthUser,
    highlightId: string,
    dto: UpdateHighlightDto,
    ifMatch?: string,
  ): Promise<HighlightDto> {
    const { userId } = await this.userContext.resolve(auth);
    const current = await this.findOwned(userId, highlightId);
    this.support.assertRevision(ifMatch, current.revision);

    const style = dto.style !== undefined ? dto.style : current.style;
    const selectedText =
      dto.selectedText !== undefined ? dto.selectedText : current.selected_text;

    const updated = await this.database.query<HighlightRow>(
      `
        UPDATE app_database.highlights
        SET style = $3, selected_text = $4, revision = revision + 1, updated_at = now()
        WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
        RETURNING ${COLUMNS}
      `,
      [highlightId, userId, style, selectedText],
    );
    return this.toDto(updated.rows[0]);
  }

  async remove(auth: AuthUser, highlightId: string): Promise<void> {
    const { userId } = await this.userContext.resolve(auth);
    await this.database.query(
      `
        UPDATE app_database.highlights
        SET deleted_at = now(), revision = revision + 1, updated_at = now()
        WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL
      `,
      [highlightId, userId],
    );
  }

  private async findOwned(
    userId: string,
    highlightId: string,
  ): Promise<HighlightRow> {
    const result = await this.database.query<HighlightRow>(
      `SELECT ${COLUMNS} FROM app_database.highlights
         WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
      [highlightId, userId],
    );
    const row = result.rows[0];
    if (!row) {
      throw this.support.notFound();
    }
    return row;
  }

  private toDto(row: HighlightRow): HighlightDto {
    return {
      id: row.id,
      bookId: row.book_id,
      bookVersionId: row.book_version_id,
      locator: row.locator,
      selectedText: row.selected_text,
      style: row.style,
      locatorStale: row.locator_stale,
      revision: row.revision,
      createdAt: row.created_at.toISOString(),
      updatedAt: row.updated_at.toISOString(),
    };
  }
}
