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

export const USER_STATUSES = [
  'ACTIVE',
  'SUSPENDED',
  'DISABLED',
  'DELETED',
] as const;
export type UserStatusFilter = (typeof USER_STATUSES)[number];

export const USER_SORTS = ['newest', 'recently_seen', 'email'] as const;
export type UserSort = (typeof USER_SORTS)[number];

export class ListUsersQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @ApiPropertyOptional({ enum: USER_STATUSES })
  @IsOptional()
  @Transform((params: TransformFnParams) => {
    const value: unknown = params.value;
    return typeof value === 'string' ? value.toUpperCase() : value;
  })
  @IsIn(USER_STATUSES)
  status?: UserStatusFilter;

  @ApiPropertyOptional({ description: 'Email or display-name search.', maxLength: 320 })
  @IsOptional()
  @IsString()
  @MaxLength(320)
  q?: string;

  @ApiPropertyOptional({ enum: USER_SORTS, default: 'newest' })
  @IsOptional()
  @IsIn(USER_SORTS)
  sort: UserSort = 'newest';
}
