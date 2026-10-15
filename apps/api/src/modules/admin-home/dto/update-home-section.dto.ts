import { Transform, type TransformFnParams } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  HOME_SECTION_STATUSES,
  HOME_SECTION_VISIBILITIES,
  type HomeSectionStatus,
  type HomeSectionVisibility,
} from './home-section-enums';

const upper = (params: TransformFnParams): unknown => {
  const value: unknown = params.value;
  return typeof value === 'string' ? value.toUpperCase() : value;
};

export class UpdateHomeSectionDto {
  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional({ enum: HOME_SECTION_STATUSES })
  @IsOptional()
  @Transform(upper)
  @IsIn(HOME_SECTION_STATUSES)
  status?: HomeSectionStatus;

  @ApiPropertyOptional({ enum: HOME_SECTION_VISIBILITIES })
  @IsOptional()
  @Transform(upper)
  @IsIn(HOME_SECTION_VISIBILITIES)
  visibility?: HomeSectionVisibility;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @ApiPropertyOptional({ maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  locale?: string;

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;
}

export class SetHomeSectionBooksDto {
  @ApiProperty({ type: [String], description: 'Ordered book ids.' })
  @IsArray()
  @ArrayMaxSize(200)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  bookIds!: string[];
}
