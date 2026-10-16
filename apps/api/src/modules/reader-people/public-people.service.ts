import { HttpStatus, Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { ErrorCodes } from '@app/api-contract/error-codes';
import { ApiException } from '@app/common/exceptions/api.exception';
import { DatabaseService } from '@app/database/database.service';
import type { ListPeopleQueryDto } from './dto/list-people-query.dto';
import type {
  PublicPersonDto,
  PublicPersonListResponseDto,
} from './dto/public-person-response.dto';
import {
  PERSON_RESOURCE,
  PERSON_TABLE,
  type PersonKind,
} from './person-kind';

interface PersonRow extends QueryResultRow {
  id: string;
  name: string;
  sort_name: string | null;
  slug: string;
  bio: string | null;
  website: string | null;
}

/**
 * Public author/translator directory. Only active (non-archived) records
 * surface; administration lives in admin-authors / admin-translators.
 */
@Injectable()
export class PublicPeopleService {
  constructor(private readonly database: DatabaseService) {}

  async list(
    kind: PersonKind,
    query: ListPeopleQueryDto,
  ): Promise<PublicPersonListResponseDto> {
    const table = PERSON_TABLE[kind];
    const conditions = ['is_active = true'];
    const values: unknown[] = [];
    if (query.q) {
      values.push(`%${query.q.trim().normalize('NFKC').toLowerCase()}%`);
      conditions.push(`search_text_normalized LIKE $${values.length}`);
    }
    const where = `WHERE ${conditions.join(' AND ')}`;

    const totalResult = await this.database.query<{ total: string }>(
      `SELECT count(*)::text AS total FROM app_database.${table} ${where}`,
      values,
    );
    const total = Number(totalResult.rows[0].total);

    const offset = (query.page - 1) * query.limit;
    const rows = await this.database.query<PersonRow>(
      `
        SELECT id, name, sort_name, slug, bio, website
        FROM app_database.${table}
        ${where}
        ORDER BY coalesce(sort_name, normalized_name) ASC
        LIMIT $${values.length + 1} OFFSET $${values.length + 2}
      `,
      [...values, query.limit, offset],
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

  async get(kind: PersonKind, id: string): Promise<PublicPersonDto> {
    const table = PERSON_TABLE[kind];
    const result = await this.database.query<PersonRow>(
      `
        SELECT id, name, sort_name, slug, bio, website
        FROM app_database.${table}
        WHERE id = $1 AND is_active = true
      `,
      [id],
    );
    const row = result.rows[0];
    if (!row) {
      throw new ApiException(
        ErrorCodes.NotFound,
        `${PERSON_RESOURCE[kind]} not found.`,
        HttpStatus.NOT_FOUND,
      );
    }
    return this.toDto(row);
  }

  private toDto(row: PersonRow): PublicPersonDto {
    return {
      id: row.id,
      name: row.name,
      sortName: row.sort_name,
      slug: row.slug,
      bio: row.bio,
      website: row.website,
    };
  }
}
