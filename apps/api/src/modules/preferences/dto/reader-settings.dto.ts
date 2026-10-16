import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const READER_THEMES = ['SYSTEM', 'LIGHT', 'DARK', 'SEPIA'] as const;
export type ReaderTheme = (typeof READER_THEMES)[number];

export const PAGING_MODES = ['PAGED', 'SCROLL'] as const;
export type PagingMode = (typeof PAGING_MODES)[number];

/**
 * PUT /me/reader-settings (P1) — partial update; only supplied fields change.
 * Numeric ranges are clamped/validated per the schema CHECK constraints.
 */
export class UpdateReaderSettingsDto {
  @ApiPropertyOptional({ maxLength: 100, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fontFamily?: string | null;

  @ApiPropertyOptional({ minimum: 0.5, maximum: 5, description: 'Font scale.' })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.5)
  @Max(5)
  fontSize?: number;

  @ApiPropertyOptional({ minimum: 0.8, maximum: 3 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.8)
  @Max(3)
  lineHeight?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 200 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(200)
  marginHorizontal?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 200 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(200)
  marginVertical?: number;

  @ApiPropertyOptional({ enum: READER_THEMES })
  @IsOptional()
  @IsIn(READER_THEMES)
  theme?: ReaderTheme;

  @ApiPropertyOptional({ enum: PAGING_MODES })
  @IsOptional()
  @IsIn(PAGING_MODES)
  pagingMode?: PagingMode;
}

export class ReaderSettingsDto {
  @ApiProperty({ nullable: true })
  fontFamily!: string | null;

  @ApiProperty()
  fontSize!: number;

  @ApiProperty()
  lineHeight!: number;

  @ApiProperty()
  marginHorizontal!: number;

  @ApiProperty()
  marginVertical!: number;

  @ApiProperty({ enum: READER_THEMES })
  theme!: string;

  @ApiProperty({ enum: PAGING_MODES })
  pagingMode!: string;

  @ApiProperty({ description: 'Optimistic-concurrency revision (ETag).' })
  revision!: number;
}
