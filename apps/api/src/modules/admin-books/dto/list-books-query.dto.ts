import { Transform, Type, type TransformFnParams } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export const BOOK_STATUSES = [
  'DRAFT',
  'IN_REVIEW',
  'CHANGES_REQUESTED',
  'APPROVED',
  'PUBLISHED',
  'UNPUBLISHED',
  'ARCHIVED',
] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number];

export const BOOK_SORTS = ['newest', 'title', 'updated'] as const;
export type BookSort = (typeof BOOK_SORTS)[number];

export class ListBooksQueryDto {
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

  @ApiPropertyOptional({ enum: BOOK_STATUSES })
  @IsOptional()
  @Transform((params: TransformFnParams) => {
    const value: unknown = params.value;
    return typeof value === 'string' ? value.toUpperCase() : value;
  })
  @IsIn(BOOK_STATUSES)
  status?: BookStatus;

  @ApiPropertyOptional({ description: 'Title search term.', maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  genreId?: string;

  @ApiPropertyOptional({ enum: BOOK_SORTS, default: 'newest' })
  @IsOptional()
  @IsIn(BOOK_SORTS)
  sort: BookSort = 'newest';
}
