import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class AcceptFeedbackDto {
  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;
}

export class RejectFeedbackDto {
  @ApiPropertyOptional({
    description: 'Reason for rejection (shown in status history).',
    maxLength: 2000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reason?: string;
}

export class ResolveFeedbackDto {
  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  resolutionNote?: string;

  @ApiPropertyOptional({ description: 'Book version that carries the fix.' })
  @IsOptional()
  @IsUUID('4')
  fixedInVersionId?: string;
}
