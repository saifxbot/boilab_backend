import { Injectable } from '@nestjs/common';
import type { QueryResultRow } from 'pg';
import { DatabaseService } from '@app/database/database.service';
import type {
  FeedbackCategoryDto,
  FeedbackCategoryListResponseDto,
} from './dto/feedback-category-response.dto';

interface CategoryRow extends QueryResultRow {
  id: string;
  code: string;
  label: string;
  description: string | null;
  display_order: number;
  is_active: boolean;
}

@Injectable()
export class AdminFeedbackCategoriesService {
  constructor(private readonly database: DatabaseService) {}

  async list(
    includeInactive: boolean,
  ): Promise<FeedbackCategoryListResponseDto> {
    const where = includeInactive ? '' : 'WHERE is_active = true';
    const rows = await this.database.query<CategoryRow>(
      `
        SELECT id, code, label, description, display_order, is_active
        FROM app_database.feedback_categories
        ${where}
        ORDER BY display_order ASC, label ASC
      `,
    );
    return { data: rows.rows.map((row) => this.toDto(row)) };
  }

  private toDto(row: CategoryRow): FeedbackCategoryDto {
    return {
      id: row.id,
      code: row.code,
      label: row.label,
      description: row.description,
      displayOrder: row.display_order,
      isActive: row.is_active,
    };
  }
}
