import { Type } from 'class-transformer';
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

export const PUBLIC_BOOK_SORTS = [
  'newest',
  'popular',
  'alphabetical',
  'recently_added',
] as const;
export type PublicBookSort = (typeof PUBLIC_BOOK_SORTS)[number];

export class ListPublicBooksQueryDto {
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

  @ApiPropertyOptional({ description: 'Genre slug.', maxLength: 140 })
  @IsOptional()
  @IsString()
  @MaxLength(140)
  genre?: string;

  @ApiPropertyOptional({ description: 'Theme slug.', maxLength: 140 })
  @IsOptional()
  @IsString()
  @MaxLength(140)
  theme?: string;

  @ApiPropertyOptional({ description: 'Mood slug.', maxLength: 140 })
  @IsOptional()
  @IsString()
  @MaxLength(140)
  mood?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  authorId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  translatorId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  seriesId?: string;

  @ApiPropertyOptional({ enum: PUBLIC_BOOK_SORTS, default: 'newest' })
  @IsOptional()
  @IsIn(PUBLIC_BOOK_SORTS)
  sort: PublicBookSort = 'newest';
}
