import { Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { DatabaseService } from '@app/database/database.service';
import type {
  PublicLanguageDto,
  PublicLanguageListResponseDto,
} from './dto/language-response.dto';

interface LanguageRow extends QueryResultRow {
  id: string;
  code: string;
  name: string;
  native_name: string | null;
  display_order: number;
}

@Injectable()
export class LanguagesService {
  constructor(private readonly database: DatabaseService) {}

  async listActive(): Promise<PublicLanguageListResponseDto> {
    const rows = await this.database.query<LanguageRow>(
      `
        SELECT id, code, name, native_name, display_order
        FROM app_database.languages
        WHERE is_active = true
        ORDER BY display_order ASC, name ASC
      `,
    );
    return { data: rows.rows.map((row) => this.toDto(row)) };
  }

  private toDto(row: LanguageRow): PublicLanguageDto {
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      nativeName: row.native_name,
      displayOrder: row.display_order,
    };
  }
}
