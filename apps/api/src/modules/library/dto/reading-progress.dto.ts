import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { BookCardDto } from '../book-card.service';

export const PROGRESS_FILTERS = ['in_progress', 'completed'] as const;
export type ProgressFilter = (typeof PROGRESS_FILTERS)[number];

export class ListProgressQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @ApiPropertyOptional({ enum: PROGRESS_FILTERS })
  @IsOptional()
  @IsIn(PROGRESS_FILTERS)
  status?: ProgressFilter;
}

export class UpsertProgressDto {
  @ApiProperty({ type: Object, description: 'Validated Readium locator.' })
  @IsObject()
  locator!: Record<string, unknown>;

  @ApiProperty({ minimum: 0, maximum: 100 })
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  percentage!: number;

  @ApiProperty({ description: 'Publication version label the locator belongs to.' })
  @IsString()
  @MaxLength(64)
  bookVersion!: string;

  @ApiProperty({ description: 'Advisory client update time (ISO-8601).' })
  @IsISO8601()
  clientUpdatedAt!: string;
}

export class ReadingProgressDto {
  @ApiProperty() bookId!: string;
  @ApiProperty({ type: Object }) locator!: Record<string, unknown>;
  @ApiProperty() percentage!: number;
  @ApiProperty() bookVersion!: string;
  @ApiProperty({ nullable: true }) chapterTocId!: string | null;
  @ApiProperty() locatorStale!: boolean;
  @ApiProperty({ nullable: true }) lastReadAt!: string | null;
  @ApiProperty({ nullable: true }) completedAt!: string | null;
  @ApiProperty() updatedAt!: string;
}

export class ReadingProgressItemDto extends ReadingProgressDto {
  @ApiProperty() book!: BookCardDto;
}

export class ProgressPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class ReadingProgressListResponseDto {
  @ApiProperty({ type: [ReadingProgressItemDto] }) data!: ReadingProgressItemDto[];
  @ApiProperty({ type: ProgressPageDto }) page!: ProgressPageDto;
}
