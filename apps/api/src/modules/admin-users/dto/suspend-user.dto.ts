import { IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class SuspendUserDto {
  @ApiPropertyOptional({
    description: 'Reason shown in audit trail / admin note.',
    maxLength: 2000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reason?: string;

  @ApiPropertyOptional({
    description: 'Optional auto-expiry for the suspension (ISO-8601).',
    example: '2026-12-31T00:00:00Z',
  })
  @IsOptional()
  @IsISO8601()
  suspendedUntil?: string;
}
