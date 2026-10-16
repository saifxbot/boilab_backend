import { Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { DatabaseService } from '@app/database/database.service';
import type {
  PublicGenreDto,
  PublicGenreListResponseDto,
} from './dto/public-genre-response.dto';

interface GenreRow extends QueryResultRow {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  display_order: number;
  book_count: string;
}

@Injectable()
export class TaxonomyService {
  constructor(private readonly database: DatabaseService) {}

  async listGenres(): Promise<PublicGenreListResponseDto> {
    const rows = await this.database.query<GenreRow>(
      `
        SELECT g.id, g.slug, g.name, g.description, g.display_order,
          (SELECT count(*)
             FROM app_database.book_genres bg
             JOIN app_database.books b ON b.id = bg.book_id
             WHERE bg.genre_id = g.id AND b.status = 'PUBLISHED'
          )::text AS book_count
        FROM app_database.genres g
        WHERE g.is_active = true
        ORDER BY g.display_order ASC, g.name ASC
      `,
    );
    return { data: rows.rows.map((row) => this.toDto(row)) };
  }

  private toDto(row: GenreRow): PublicGenreDto {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      displayOrder: row.display_order,
      bookCount: Number(row.book_count),
    };
  }
}
