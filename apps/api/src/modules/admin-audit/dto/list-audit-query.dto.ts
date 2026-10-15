import { Transform, Type, type TransformFnParams } from 'class-transformer';
import {
  IsIn,
  IsISO8601,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export const AUDIT_ACTOR_TYPES = ['USER', 'STAFF', 'SYSTEM'] as const;
export type AuditActorTypeFilter = (typeof AUDIT_ACTOR_TYPES)[number];

export class ListAuditQueryDto {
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

  @ApiPropertyOptional({ enum: AUDIT_ACTOR_TYPES })
  @IsOptional()
  @Transform((params: TransformFnParams) => {
    const value: unknown = params.value;
    return typeof value === 'string' ? value.toUpperCase() : value;
  })
  @IsIn(AUDIT_ACTOR_TYPES)
  actorType?: AuditActorTypeFilter;

  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  action?: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  resourceType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  resourceId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  actorUserId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  actorStaffProfileId?: string;

  @ApiPropertyOptional({ description: 'Inclusive lower bound (ISO-8601).' })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({ description: 'Exclusive upper bound (ISO-8601).' })
  @IsOptional()
  @IsISO8601()
  to?: string;
}
