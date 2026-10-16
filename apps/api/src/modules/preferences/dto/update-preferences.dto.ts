import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * PUT /me/preferences (MVP) — taxonomy affinity only. Reader display settings
 * and notification toggles are separate endpoints per API spec v1.2
 * (/me/reader-settings, /me/notification-preferences).
 */
export class UpdatePreferencesDto {
  @ApiPropertyOptional({
    type: [String],
    description: 'Preferred genre ids, in rank order. Replaces the current set.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('4', { each: true })
  genreIds?: string[];

  @ApiPropertyOptional({ type: [String], description: 'Preferred theme ids.' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('4', { each: true })
  themeIds?: string[];

  @ApiPropertyOptional({ type: [String], description: 'Preferred mood ids.' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('4', { each: true })
  moodIds?: string[];
}
