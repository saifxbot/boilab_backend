import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const PREVIEW_MODES = ['PERCENTAGE', 'RANGE', 'SAMPLE_FILE'] as const;
export type PreviewMode = (typeof PREVIEW_MODES)[number];

export class UpdatePreviewSettingsDto {
  @ApiProperty({ description: 'Whether preview is offered for this book.' })
  @IsBoolean()
  enabled!: boolean;

  @ApiProperty({ enum: PREVIEW_MODES })
  @Transform((params: TransformFnParams) => {
    const value: unknown = params.value;
    return typeof value === 'string' ? value.toUpperCase() : value;
  })
  @IsIn(PREVIEW_MODES)
  mode!: PreviewMode;

  @ApiPropertyOptional({
    minimum: 0,
    maximum: 100,
    description: 'Required when mode is PERCENTAGE.',
  })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  percentage?: number;

  @ApiPropertyOptional({
    type: Object,
    description: 'Required when mode is RANGE (EPUB CFI locator).',
  })
  @IsOptional()
  @IsObject()
  rangeStartLocator?: Record<string, unknown>;

  @ApiPropertyOptional({ type: Object, description: 'Required when mode is RANGE.' })
  @IsOptional()
  @IsObject()
  rangeEndLocator?: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'Required when mode is SAMPLE_FILE.' })
  @IsOptional()
  @IsUUID('4')
  sampleFileId?: string;

  @ApiPropertyOptional({ description: 'Book version the preview is bound to.' })
  @IsOptional()
  @IsUUID('4')
  bookVersionId?: string;
}
