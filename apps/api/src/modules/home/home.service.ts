import { Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import type { AuthUser } from '@app/auth/auth-user';
import { UserContextService } from '@app/auth/user-context.service';
import { DatabaseService } from '@app/database/database.service';
import { StorageService } from '@app/storage/storage.service';
import type { BookSummaryDto } from '../catalog/dto/book-response.dto';
import type {
  ContinueReadingItemDto,
  HomeGenreRefDto,
  HomeResponseDto,
  HomeSectionBlockDto,
} from './dto/home-response.dto';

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

interface SectionRow extends SummaryRow {
  section_key: string;
  section_title: string;
  section_type: string;
}

interface ContinueRow extends SummaryRow {
  percentage: string;
  last_read_at: Date | null;
}

const COVER_SQL = `(SELECT f.s3_key FROM app_database.book_files f
  WHERE f.book_id = b.id AND f.role = 'COVER' AND f.status = 'ACTIVE'
  ORDER BY f.is_primary DESC, f.created_at DESC LIMIT 1) AS cover_s3_key`;
const AUTHORS_SQL = `(SELECT coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'slug', a.slug) ORDER BY ba.display_order), '[]'::json)
  FROM app_database.book_authors ba JOIN app_database.authors a ON a.id = ba.author_id WHERE ba.book_id = b.id) AS authors`;
const SUMMARY_COLS = `b.id, b.slug, b.title, b.subtitle, b.reading_language_id, b.published_at, ${COVER_SQL}, ${AUTHORS_SQL}`;

const SECTION_LIMIT = 12;
const LIST_LIMIT = 12;

@Injectable()
export class HomeService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: StorageService,
    private readonly userContext: UserContextService,
  ) {}

  async getHome(
    auth: AuthUser | undefined,
    locale: string,
  ): Promise<HomeResponseDto> {
    const context = await this.userContext.resolveOptional(auth);

    const [sections, newReleases, popular, genres, continueReading] =
      await Promise.all([
        this.fetchSections(locale),
        this.fetchNewReleases(),
        this.fetchPopular(),
        this.fetchGenres(),
        context ? this.fetchContinueReading(context.userId) : Promise.resolve(null),
      ]);

    return { sections, newReleases, popular, genres, continueReading };
  }

  private async fetchSections(
    locale: string,
  ): Promise<HomeSectionBlockDto[]> {
    const result = await this.database.query<SectionRow>(
      `
        SELECT s.key AS section_key, s.title AS section_title, s.type AS section_type,
               s.display_order AS section_order, sb.display_order AS book_order,
               ${SUMMARY_COLS}
        FROM app_database.home_sections s
        JOIN app_database.home_section_books sb ON sb.home_section_id = s.id
        JOIN app_database.books b ON b.id = sb.book_id AND b.status = 'PUBLISHED'
        WHERE s.status = 'ACTIVE' AND (s.locale = '*' OR s.locale = $1)
        ORDER BY s.display_order ASC, sb.display_order ASC
      `,
      [locale],
    );

    const blocks: HomeSectionBlockDto[] = [];
    const index = new Map<string, HomeSectionBlockDto>();
    for (const row of result.rows) {
      let block = index.get(row.section_key);
      if (!block) {
        block = {
          key: row.section_key,
          title: row.section_title,
          type: row.section_type,
          books: [],
        };
        index.set(row.section_key, block);
        blocks.push(block);
      }
      if (block.books.length < SECTION_LIMIT) {
        block.books.push(await this.toSummary(row));
      }
    }
    return blocks;
  }

  private async fetchNewReleases(): Promise<BookSummaryDto[]> {
    const result = await this.database.query<SummaryRow>(
      `
        SELECT ${SUMMARY_COLS}
        FROM app_database.books b
        WHERE b.status = 'PUBLISHED'
        ORDER BY b.published_at DESC NULLS LAST
        LIMIT ${LIST_LIMIT}
      `,
    );
    return Promise.all(result.rows.map((row) => this.toSummary(row)));
  }

  private async fetchPopular(): Promise<BookSummaryDto[]> {
    const result = await this.database.query<SummaryRow>(
      `
        SELECT ${SUMMARY_COLS}
        FROM app_database.books b
        WHERE b.status = 'PUBLISHED'
        ORDER BY (SELECT coalesce(sum(m.reader_opens), 0)
                  FROM app_database.book_metrics m WHERE m.book_id = b.id) DESC,
                 b.published_at DESC NULLS LAST
        LIMIT ${LIST_LIMIT}
      `,
    );
    return Promise.all(result.rows.map((row) => this.toSummary(row)));
  }

  private async fetchGenres(): Promise<HomeGenreRefDto[]> {
    const result = await this.database.query<{
      id: string;
      slug: string;
      name: string;
    }>(
      `
        SELECT id, slug, name
        FROM app_database.genres
        WHERE is_active = true
        ORDER BY display_order ASC, name ASC
        LIMIT 24
      `,
    );
    return result.rows;
  }

  private async fetchContinueReading(
    userId: string,
  ): Promise<ContinueReadingItemDto[]> {
    const result = await this.database.query<ContinueRow>(
      `
        SELECT ${SUMMARY_COLS}, rp.percentage, rp.last_read_at
        FROM app_database.reading_progress rp
        JOIN app_database.books b ON b.id = rp.book_id AND b.status = 'PUBLISHED'
        WHERE rp.user_id = $1
        ORDER BY rp.last_read_at DESC
        LIMIT ${LIST_LIMIT}
      `,
      [userId],
    );
    return Promise.all(
      result.rows.map(async (row) => ({
        book: await this.toSummary(row),
        progressPercentage: Number(row.percentage),
        lastReadAt: row.last_read_at ? row.last_read_at.toISOString() : null,
      })),
    );
  }

  private async toSummary(row: SummaryRow): Promise<BookSummaryDto> {
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      subtitle: row.subtitle,
      authors: Array.isArray(row.authors)
        ? (row.authors as BookSummaryDto['authors'])
        : [],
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
}
