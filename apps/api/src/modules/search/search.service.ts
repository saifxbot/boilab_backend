import { Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { DatabaseService } from '@app/database/database.service';
import { StorageService } from '@app/storage/storage.service';
import type {
  SearchBookDto,
  SearchPageDto,
  SearchPersonDto,
  SearchQueryDto,
  SearchResponseDto,
} from './dto/search.dto';

/** Per-category cap when searching across all types. */
const ALL_LIMIT = 10;

interface BookRow extends QueryResultRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  cover_s3_key: string | null;
  authors: unknown;
}

interface PersonRow extends QueryResultRow {
  id: string;
  name: string;
  slug: string;
}

/**
 * PostgreSQL FTS (`search_vector` tsvector, 'simple' config) + pg_trgm
 * typo-tolerant matching over published books and active people. Ranking is
 * server-owned (ts_rank + trigram similarity); clients never pass raw SQL.
 */
@Injectable()
export class SearchService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: StorageService,
  ) {}

  async search(query: SearchQueryDto): Promise<SearchResponseDto> {
    const q = query.q;
    const norm = q.toLowerCase();
    const single = query.type !== 'all';
    const limit = single ? query.limit : ALL_LIMIT;
    const offset = single ? (query.page - 1) * query.limit : 0;

    let books: SearchBookDto[] = [];
    let authors: SearchPersonDto[] = [];
    let translators: SearchPersonDto[] = [];
    let page: SearchPageDto | null = null;

    if (query.type === 'all' || query.type === 'books') {
      const result = await this.searchBooks(q, norm, limit, offset);
      books = result.data;
      if (query.type === 'books') page = this.page(query, result.total, books.length);
    }
    if (query.type === 'all' || query.type === 'authors') {
      const result = await this.searchPeople('authors', q, norm, limit, offset);
      authors = result.data;
      if (query.type === 'authors') page = this.page(query, result.total, authors.length);
    }
    if (query.type === 'all' || query.type === 'translators') {
      const result = await this.searchPeople('translators', q, norm, limit, offset);
      translators = result.data;
      if (query.type === 'translators')
        page = this.page(query, result.total, translators.length);
    }

    return { query: q, type: query.type, books, authors, translators, page };
  }

  private async searchBooks(
    q: string,
    norm: string,
    limit: number,
    offset: number,
  ): Promise<{ data: SearchBookDto[]; total: number }> {
    // pg_trgm lives in the app_database schema and is not on the connection
    // search_path, so its % operator / similarity() are schema-qualified.
    const where = `
      b.status = 'PUBLISHED'
      AND (
        b.search_vector @@ websearch_to_tsquery('simple', $1)
        OR b.search_text_normalized OPERATOR(app_database.%) $2::text
      )
    `;

    const total = Number(
      (
        await this.database.query<{ total: string }>(
          `SELECT count(*)::text AS total FROM app_database.books b WHERE ${where}`,
          [q, norm],
        )
      ).rows[0].total,
    );

    const rows = await this.database.query<BookRow>(
      `
        SELECT b.id, b.slug, b.title, b.subtitle,
          (SELECT f.s3_key FROM app_database.book_files f
             WHERE f.book_id = b.id AND f.role = 'COVER' AND f.status = 'ACTIVE'
             ORDER BY f.is_primary DESC, f.created_at DESC LIMIT 1) AS cover_s3_key,
          (SELECT coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'slug', a.slug) ORDER BY ba.display_order), '[]'::json)
             FROM app_database.book_authors ba JOIN app_database.authors a ON a.id = ba.author_id
             WHERE ba.book_id = b.id) AS authors
        FROM app_database.books b
        WHERE ${where}
        ORDER BY
          ts_rank(b.search_vector, websearch_to_tsquery('simple', $1))
            + app_database.similarity(b.search_text_normalized, $2::text) DESC,
          b.published_at DESC NULLS LAST
        LIMIT $3 OFFSET $4
      `,
      [q, norm, limit, offset],
    );

    const data = await Promise.all(
      rows.rows.map(async (row) => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        subtitle: row.subtitle,
        coverUrl: await this.signCover(row.cover_s3_key),
        authors: Array.isArray(row.authors)
          ? (row.authors as SearchBookDto['authors'])
          : [],
      })),
    );
    return { data, total };
  }

  private async searchPeople(
    table: 'authors' | 'translators',
    q: string,
    norm: string,
    limit: number,
    offset: number,
  ): Promise<{ data: SearchPersonDto[]; total: number }> {
    const where = `
      p.is_active = true AND p.archived_at IS NULL
      AND (
        p.search_vector @@ websearch_to_tsquery('simple', $1)
        OR p.search_text_normalized OPERATOR(app_database.%) $2::text
      )
    `;

    const total = Number(
      (
        await this.database.query<{ total: string }>(
          `SELECT count(*)::text AS total FROM app_database.${table} p WHERE ${where}`,
          [q, norm],
        )
      ).rows[0].total,
    );

    const rows = await this.database.query<PersonRow>(
      `
        SELECT p.id, p.name, p.slug
        FROM app_database.${table} p
        WHERE ${where}
        ORDER BY
          ts_rank(p.search_vector, websearch_to_tsquery('simple', $1))
            + app_database.similarity(p.search_text_normalized, $2::text) DESC,
          p.name ASC
        LIMIT $3 OFFSET $4
      `,
      [q, norm, limit, offset],
    );
    return {
      data: rows.rows.map((row) => ({ id: row.id, name: row.name, slug: row.slug })),
      total,
    };
  }

  private page(
    query: SearchQueryDto,
    total: number,
    returned: number,
  ): SearchPageDto {
    const offset = (query.page - 1) * query.limit;
    return {
      number: query.page,
      limit: query.limit,
      total,
      hasNext: offset + returned < total,
    };
  }

  private async signCover(key: string | null): Promise<string | null> {
    if (!key) return null;
    const signed = await this.storage.createProtectedContentUrl(key);
    return signed.url;
  }
}
