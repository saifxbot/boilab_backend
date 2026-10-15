import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Min,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  HOME_SECTION_STATUSES,
  HOME_SECTION_TYPES,
  HOME_SECTION_VISIBILITIES,
  type HomeSectionStatus,
  type HomeSectionType,
  type HomeSectionVisibility,
} from './home-section-enums';

const upper = (params: TransformFnParams): unknown => {
  const value: unknown = params.value;
  return typeof value === 'string' ? value.toUpperCase() : value;
};

export class CreateHomeSectionDto {
  @ApiProperty({
    description: 'Stable machine key for the section.',
    example: 'featured-this-week',
    maxLength: 100,
  })
  @IsString()
  @Matches(/^[a-z0-9][a-z0-9-]{1,98}[a-z0-9]$/, {
    message: 'key must be lowercase alphanumeric with hyphens.',
  })
  key!: string;

  @ApiProperty({ maxLength: 200 })
  @IsString()
  @MaxLength(200)
  title!: string;

  @ApiProperty({ enum: HOME_SECTION_TYPES })
  @Transform(upper)
  @IsIn(HOME_SECTION_TYPES)
  type!: HomeSectionType;

  @ApiPropertyOptional({
    description: 'Required when type is COLLECTION; forbidden otherwise.',
  })
  @IsOptional()
  @IsUUID('4')
  collectionId?: string;

  @ApiPropertyOptional({ default: '*', maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  locale?: string;

  @ApiPropertyOptional({ enum: HOME_SECTION_VISIBILITIES, default: 'PUBLIC' })
  @IsOptional()
  @Transform(upper)
  @IsIn(HOME_SECTION_VISIBILITIES)
  visibility?: HomeSectionVisibility;

  @ApiPropertyOptional({ enum: HOME_SECTION_STATUSES, default: 'INACTIVE' })
  @IsOptional()
  @Transform(upper)
  @IsIn(HOME_SECTION_STATUSES)
  status?: HomeSectionStatus;

  @ApiPropertyOptional({ minimum: 0, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;
}
