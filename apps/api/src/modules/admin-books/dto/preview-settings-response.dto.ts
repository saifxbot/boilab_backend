import { ApiProperty } from '@nestjs/swagger';

export class PreviewSettingsDto {
  @ApiProperty({
    description: 'False when no settings row exists yet (defaults shown).',
  })
  configured!: boolean;

  @ApiProperty() enabled!: boolean;
  @ApiProperty() mode!: string;
  @ApiProperty({ nullable: true }) percentage!: number | null;
  @ApiProperty({ nullable: true, type: Object })
  rangeStartLocator!: Record<string, unknown> | null;
  @ApiProperty({ nullable: true, type: Object })
  rangeEndLocator!: Record<string, unknown> | null;
  @ApiProperty({ nullable: true }) sampleFileId!: string | null;
  @ApiProperty({ nullable: true }) bookVersionId!: string | null;
  @ApiProperty() needsRevalidation!: boolean;
  @ApiProperty({ nullable: true }) lastValidatedAt!: string | null;
  @ApiProperty({ description: 'Revision; 0 when not yet configured.' })
  revision!: number;
}
