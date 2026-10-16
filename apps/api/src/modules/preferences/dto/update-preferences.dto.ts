import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const READER_THEMES = ['SYSTEM', 'LIGHT', 'DARK', 'SEPIA'] as const;
export type ReaderTheme = (typeof READER_THEMES)[number];

export const PAGING_MODES = ['PAGED', 'SCROLL'] as const;
export type PagingMode = (typeof PAGING_MODES)[number];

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

export class NotificationPreferenceInputDto {
  @ApiProperty({ maxLength: 64, example: 'NEW_RELEASES' })
  @IsString()
  @Length(1, 64)
  categoryCode!: string;

  @ApiProperty()
  @IsBoolean()
  enabled!: boolean;
}

export class UpdatePreferencesDto {
  @ApiPropertyOptional({
    type: [String],
    description: 'Preferred genre ids, in rank order. Replaces the current set.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  genreIds?: string[];

  @ApiPropertyOptional({ type: [String], description: 'Preferred theme ids.' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  themeIds?: string[];

  @ApiPropertyOptional({ type: [String], description: 'Preferred mood ids.' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  moodIds?: string[];

  @ApiPropertyOptional({ type: UpdateReaderSettingsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateReaderSettingsDto)
  readerSettings?: UpdateReaderSettingsDto;

  @ApiPropertyOptional({ type: [NotificationPreferenceInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => NotificationPreferenceInputDto)
  notifications?: NotificationPreferenceInputDto[];
}
