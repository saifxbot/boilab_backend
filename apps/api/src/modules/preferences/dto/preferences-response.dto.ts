import { ApiProperty } from '@nestjs/swagger';
import { PAGING_MODES, READER_THEMES } from './update-preferences.dto';

export class TaxonomyPreferencesDto {
  @ApiProperty({ type: [String] })
  genreIds!: string[];

  @ApiProperty({ type: [String] })
  themeIds!: string[];

  @ApiProperty({ type: [String] })
  moodIds!: string[];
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

  @ApiProperty({ description: 'Monotonic revision; 0 when never configured.' })
  revision!: number;
}

export class NotificationPreferenceDto {
  @ApiProperty()
  categoryCode!: string;

  @ApiProperty()
  enabled!: boolean;
}

export class PreferencesDto {
  @ApiProperty({ type: TaxonomyPreferencesDto })
  taxonomy!: TaxonomyPreferencesDto;

  @ApiProperty({ type: ReaderSettingsDto })
  readerSettings!: ReaderSettingsDto;

  @ApiProperty({ type: [NotificationPreferenceDto] })
  notifications!: NotificationPreferenceDto[];

  @ApiProperty({
    nullable: true,
    description: 'When the reader first completed preference selection.',
  })
  configuredAt!: string | null;
}
