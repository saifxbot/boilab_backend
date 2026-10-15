import { Transform, Type, type TransformFnParams } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  HOME_SECTION_STATUSES,
  HOME_SECTION_TYPES,
  type HomeSectionStatus,
  type HomeSectionType,
} from './home-section-enums';

export class ListHomeSectionsQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 50;

  @ApiPropertyOptional({ enum: HOME_SECTION_STATUSES })
  @IsOptional()
  @Transform((params: TransformFnParams) => {
    const value: unknown = params.value;
    return typeof value === 'string' ? value.toUpperCase() : value;
  })
  @IsIn(HOME_SECTION_STATUSES)
  status?: HomeSectionStatus;

  @ApiPropertyOptional({ enum: HOME_SECTION_TYPES })
  @IsOptional()
  @Transform((params: TransformFnParams) => {
    const value: unknown = params.value;
    return typeof value === 'string' ? value.toUpperCase() : value;
  })
  @IsIn(HOME_SECTION_TYPES)
  type?: HomeSectionType;

  @ApiPropertyOptional({ maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  locale?: string;
}
