import { HttpStatus, Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { ErrorCodes } from '@app/api-contract/error-codes';
import type { AuthUser } from '@app/auth/auth-user';
import { UserContextService } from '@app/auth/user-context.service';
import { ApiException } from '@app/common/exceptions/api.exception';
import { DatabaseService } from '@app/database/database.service';
import { StorageService } from '@app/storage/storage.service';
import type { ListPublicBooksQueryDto } from './dto/list-books-query.dto';
import type {
  BookDetailDto,
  BookListResponseDto,
  BookPreviewDto,
  BookSummaryDto,
  PreviewAccessDto,
} from './dto/book-response.dto';

interface SummaryRow extends QueryResultRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  reading_language_id: string;
  published_at: Date | null;
  cover_s3_key: string | null;
  authors: unknown;
}

interface DetailRow extends SummaryRow {
  original_title: string | null;
  description: string;
  source_language_id: string;
  publisher_id: string | null;
  original_publication_date: Date | string | null;
  current_version_id: string | null;
  translators: unknown;
  genres: unknown;
  themes: unknown;
  moods: unknown;
  preview_enabled: boolean;
}

interface PreviewRow extends QueryResultRow {
  enabled: boolean;
  mode: string;
  percentage: string | number | null;
  sample_file_id: string | null;
  sample_s3_key: string | null;
}

@Injectable()
export class CatalogService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: StorageService,
    private readonly userContext: UserContextService,
  ) {}

  async listBooks(
    query: ListPublicBooksQueryDto,
  ): Promise<BookListResponseDto> {
    const conditions = [`b.status = 'PUBLISHED'`];
    const values: unknown[] = [];
    const add = (clause: (p: string) => string, value: unknown): void => {
      values.push(value);
      conditions.push(clause(`$${values.length}`));
    };

    if (query.genre)
      add(
        (p) =>
          `EXISTS (SELECT 1 FROM app_database.book_genres bg JOIN app_database.genres g ON g.id = bg.genre_id WHERE bg.book_id = b.id AND g.slug = ${p})`,
        query.genre,
      );
    if (query.theme)
      add(
        (p) =>
          `EXISTS (SELECT 1 FROM app_database.book_themes bt JOIN app_database.themes t ON t.id = bt.theme_id WHERE bt.book_id = b.id AND t.slug = ${p})`,
        query.theme,
      );
    if (query.mood)
      add(
        (p) =>
          `EXISTS (SELECT 1 FROM app_database.book_moods bm JOIN app_database.moods m ON m.id = bm.mood_id WHERE bm.book_id = b.id AND m.slug = ${p})`,
        query.mood,
      );
    if (query.authorId)
      add(
        (p) =>
          `EXISTS (SELECT 1 FROM app_database.book_authors ba WHERE ba.book_id = b.id AND ba.author_id = ${p}::uuid)`,
        query.authorId,
      );
    if (query.translatorId)
      add(
        (p) =>
          `EXISTS (SELECT 1 FROM app_database.book_translators bt WHERE bt.book_id = b.id AND bt.translator_id = ${p}::uuid)`,
        query.translatorId,
      );
    if (query.seriesId)
      add(
        (p) =>
          `EXISTS (SELECT 1 FROM app_database.series_books sb WHERE sb.book_id = b.id AND sb.series_id = ${p}::uuid)`,
        query.seriesId,
      );

    const where = `WHERE ${conditions.join(' AND ')}`;
    const orderBy =
      query.sort === 'alphabetical'
        ? 'b.title_normalized ASC'
        : query.sort === 'recently_added'
          ? 'b.created_at DESC'
          : query.sort === 'popular'
            ? `(SELECT coalesce(sum(m.reader_opens), 0) FROM app_database.book_metrics m WHERE m.book_id = b.id) DESC, b.published_at DESC NULLS LAST`
            : 'b.published_at DESC NULLS LAST';

    const totalResult = await this.database.query<{ total: string }>(
      `SELECT count(*)::text AS total FROM app_database.books b ${where}`,
      values,
    );
    const total = Number(totalResult.rows[0].total);

    const offset = (query.page - 1) * query.limit;
    const rows = await this.database.query<SummaryRow>(
      `
        SELECT b.id, b.slug, b.title, b.subtitle, b.reading_language_id,
               b.published_at, ${this.coverKeySql}, ${this.authorsSql}
        FROM app_database.books b
        ${where}
        ORDER BY ${orderBy}
        LIMIT $${values.length + 1} OFFSET $${values.length + 2}
      `,
      [...values, query.limit, offset],
    );

    const data = await Promise.all(
      rows.rows.map((row) => this.toSummary(row)),
    );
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

  async getBook(
    bookId: string,
    auth: AuthUser | undefined,
  ): Promise<BookDetailDto> {
    const result = await this.database.query<DetailRow>(
      `
        SELECT b.id, b.slug, b.title, b.subtitle, b.original_title, b.description,
               b.source_language_id, b.reading_language_id, b.publisher_id,
               b.original_publication_date, b.published_at, b.current_version_id,
               ${this.coverKeySql}, ${this.authorsSql},
               (SELECT coalesce(json_agg(json_build_object('id', tr.id, 'name', tr.name, 'slug', tr.slug) ORDER BY bt.display_order), '[]'::json)
                  FROM app_database.book_translators bt JOIN app_database.translators tr ON tr.id = bt.translator_id WHERE bt.book_id = b.id) AS translators,
               (SELECT coalesce(json_agg(json_build_object('id', g.id, 'name', g.name, 'slug', g.slug) ORDER BY g.display_order), '[]'::json)
                  FROM app_database.book_genres bg JOIN app_database.genres g ON g.id = bg.genre_id WHERE bg.book_id = b.id) AS genres,
               (SELECT coalesce(json_agg(json_build_object('id', th.id, 'name', th.name, 'slug', th.slug) ORDER BY th.display_order), '[]'::json)
                  FROM app_database.book_themes bth JOIN app_database.themes th ON th.id = bth.theme_id WHERE bth.book_id = b.id) AS themes,
               (SELECT coalesce(json_agg(json_build_object('id', mo.id, 'name', mo.name, 'slug', mo.slug) ORDER BY mo.display_order), '[]'::json)
                  FROM app_database.book_moods bm JOIN app_database.moods mo ON mo.id = bm.mood_id WHERE bm.book_id = b.id) AS moods,
               coalesce((SELECT ps.enabled FROM app_database.preview_settings ps WHERE ps.book_id = b.id), false) AS preview_enabled
        FROM app_database.books b
        WHERE b.id = $1 AND b.status = 'PUBLISHED'
      `,
      [bookId],
    );
    const row = result.rows[0];
    if (!row) {
      throw this.notFound();
    }

    const context = await this.userContext.resolveOptional(auth);
    const coverUrl = await this.signCover(row.cover_s3_key);
    const readingState = context
      ? await this.fetchReadingState(context.userId, bookId)
      : null;

    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      subtitle: row.subtitle,
      originalTitle: row.original_title,
      description: row.description,
      sourceLanguageId: row.source_language_id,
      readingLanguageId: row.reading_language_id,
      publisherId: row.publisher_id,
      originalPublicationDate: this.dateOnly(row.original_publication_date),
      publishedAt: row.published_at ? row.published_at.toISOString() : null,
      currentVersionId: row.current_version_id,
      coverUrl,
      authors: this.asArray(row.authors),
      translators: this.asArray(row.translators),
      genres: this.asArray(row.genres),
      themes: this.asArray(row.themes),
      moods: this.asArray(row.moods),
      accessState: {
        canRead: context !== null,
        reason: context !== null ? null : 'LOGIN_REQUIRED',
        previewAvailable: row.preview_enabled,
      },
      readingState,
    };
  }

  async getPreview(bookId: string): Promise<BookPreviewDto> {
    await this.assertPublished(bookId);
    const preview = await this.fetchPreview(bookId);
    return {
      bookId,
      enabled: preview?.enabled ?? false,
      mode: preview?.mode ?? null,
      percentage:
        preview && preview.percentage !== null
          ? Number(preview.percentage)
          : null,
      sampleAvailable: Boolean(preview?.sample_s3_key),
    };
  }

  async getPreviewAccess(bookId: string): Promise<PreviewAccessDto> {
    await this.assertPublished(bookId);
    const preview = await this.fetchPreview(bookId);
    if (!preview || !preview.enabled) {
      throw new ApiException(
        ErrorCodes.NotFound,
        'Preview is not available for this book.',
        HttpStatus.NOT_FOUND,
      );
    }
    if (!preview.sample_s3_key) {
      throw new ApiException(
        ErrorCodes.NotFound,
        'Preview sample is not ready yet.',
        HttpStatus.NOT_FOUND,
      );
    }
    const signed = await this.storage.createProtectedContentUrl(
      preview.sample_s3_key,
    );
    return {
      url: signed.url,
      expiresAt: signed.expiresAt,
      mode: preview.mode,
      percentage:
        preview.percentage !== null ? Number(preview.percentage) : null,
    };
  }

  private get coverKeySql(): string {
    return `(SELECT f.s3_key FROM app_database.book_files f
             WHERE f.book_id = b.id AND f.role = 'COVER' AND f.status = 'ACTIVE'
             ORDER BY f.is_primary DESC, f.created_at DESC LIMIT 1) AS cover_s3_key`;
  }

  private get authorsSql(): string {
    return `(SELECT coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'slug', a.slug) ORDER BY ba.display_order), '[]'::json)
             FROM app_database.book_authors ba JOIN app_database.authors a ON a.id = ba.author_id WHERE ba.book_id = b.id) AS authors`;
  }

  private async fetchPreview(bookId: string): Promise<PreviewRow | null> {
    const result = await this.database.query<PreviewRow>(
      `
        SELECT ps.enabled, ps.mode, ps.percentage, ps.sample_file_id,
          coalesce(
            (SELECT f.s3_key FROM app_database.book_files f WHERE f.id = ps.sample_file_id AND f.status = 'ACTIVE'),
            (SELECT f.s3_key FROM app_database.book_files f WHERE f.book_id = ps.book_id AND f.role = 'PREVIEW' AND f.status = 'ACTIVE' ORDER BY f.created_at DESC LIMIT 1)
          ) AS sample_s3_key
        FROM app_database.preview_settings ps
        WHERE ps.book_id = $1
      `,
      [bookId],
    );
    return result.rows[0] ?? null;
  }

  private async fetchReadingState(
    userId: string,
    bookId: string,
  ): Promise<BookDetailDto['readingState']> {
    const result = await this.database.query<{
      library_status: string | null;
      percentage: string | null;
      last_read_at: Date | null;
    }>(
      `
        SELECT
          (SELECT status FROM app_database.user_library WHERE user_id = $1 AND book_id = $2) AS library_status,
          rp.percentage, rp.last_read_at
        FROM (SELECT 1) one
        LEFT JOIN app_database.reading_progress rp
          ON rp.user_id = $1 AND rp.book_id = $2
      `,
      [userId, bookId],
    );
    const row = result.rows[0];
    if (!row || (!row.library_status && row.percentage === null)) {
      return {
        libraryStatus: row?.library_status ?? null,
        progressPercentage: null,
        lastReadAt: null,
      };
    }
    return {
      libraryStatus: row.library_status,
      progressPercentage:
        row.percentage !== null ? Number(row.percentage) : null,
      lastReadAt: row.last_read_at ? row.last_read_at.toISOString() : null,
    };
  }

  private async assertPublished(bookId: string): Promise<void> {
    const result = await this.database.query(
      `SELECT 1 FROM app_database.books WHERE id = $1 AND status = 'PUBLISHED'`,
      [bookId],
    );
    if (result.rowCount === 0) {
      throw this.notFound();
    }
  }

  private async toSummary(row: SummaryRow): Promise<BookSummaryDto> {
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      subtitle: row.subtitle,
      authors: this.asArray(row.authors),
      coverUrl: await this.signCover(row.cover_s3_key),
      readingLanguageId: row.reading_language_id,
      publishedAt: row.published_at ? row.published_at.toISOString() : null,
    };
  }

  private async signCover(key: string | null): Promise<string | null> {
    if (!key) return null;
    const signed = await this.storage.createProtectedContentUrl(key);
    return signed.url;
  }

  private asArray<T>(value: unknown): T[] {
    return Array.isArray(value) ? (value as T[]) : [];
  }

  private dateOnly(value: Date | string | null): string | null {
    if (value === null) return null;
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    return value.slice(0, 10);
  }

  private notFound(): ApiException {
    return new ApiException(
      ErrorCodes.NotFound,
      'Book not found.',
      HttpStatus.NOT_FOUND,
    );
  }
}
