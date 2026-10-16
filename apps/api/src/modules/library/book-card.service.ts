import { Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { DatabaseService } from '@app/database/database.service';
import { StorageService } from '@app/storage/storage.service';

export interface BookCardDto {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  coverUrl: string | null;
  readingLanguageId: string;
  authors: { id: string; name: string; slug: string }[];
}

interface CardRow extends QueryResultRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  reading_language_id: string;
  cover_s3_key: string | null;
  authors: unknown;
}

/**
 * Projects compact book "cards" (summary + signed cover + authors) for a set of
 * book ids. Shared by library and reading-progress list projections so cover
 * signing and the authors subquery live in one place.
 */
@Injectable()
export class BookCardService {
  constructor(
    private readonly database: DatabaseService,
    private readonly storage: StorageService,
  ) {}

  async projectMany(bookIds: string[]): Promise<Map<string, BookCardDto>> {
    const map = new Map<string, BookCardDto>();
    if (bookIds.length === 0) {
      return map;
    }
    const result = await this.database.query<CardRow>(
      `
        SELECT b.id, b.slug, b.title, b.subtitle, b.reading_language_id,
          (SELECT f.s3_key FROM app_database.book_files f
             WHERE f.book_id = b.id AND f.role = 'COVER' AND f.status = 'ACTIVE'
             ORDER BY f.is_primary DESC, f.created_at DESC LIMIT 1) AS cover_s3_key,
          (SELECT coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'slug', a.slug) ORDER BY ba.display_order), '[]'::json)
             FROM app_database.book_authors ba JOIN app_database.authors a ON a.id = ba.author_id
             WHERE ba.book_id = b.id) AS authors
        FROM app_database.books b
        WHERE b.id = ANY($1::uuid[])
      `,
      [bookIds],
    );

    await Promise.all(
      result.rows.map(async (row) => {
        map.set(row.id, {
          id: row.id,
          slug: row.slug,
          title: row.title,
          subtitle: row.subtitle,
          coverUrl: await this.signCover(row.cover_s3_key),
          readingLanguageId: row.reading_language_id,
          authors: Array.isArray(row.authors)
            ? (row.authors as BookCardDto['authors'])
            : [],
        });
      }),
    );
    return map;
  }

  private async signCover(key: string | null): Promise<string | null> {
    if (!key) return null;
    const signed = await this.storage.createProtectedContentUrl(key);
    return signed.url;
  }
}
