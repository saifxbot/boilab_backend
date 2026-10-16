import { ApiProperty } from '@nestjs/swagger';

/**
 * GET/PUT /me/preferences response — taxonomy affinity selections and the
 * first-time-configured timestamp.
 */
export class PreferencesDto {
  @ApiProperty({ type: [String] })
  genreIds!: string[];

  @ApiProperty({ type: [String] })
  themeIds!: string[];

  @ApiProperty({ type: [String] })
  moodIds!: string[];

  @ApiProperty({
    nullable: true,
    description: 'When the reader first completed preference selection.',
  })
  configuredAt!: string | null;
}
