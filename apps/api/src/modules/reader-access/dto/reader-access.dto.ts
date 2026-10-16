import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * POST /books/:bookId/access body — optional client/device context used for
 * rate limiting and future per-device policy. Never carries an owner id.
 */
export class RequestAccessDto {
  @ApiPropertyOptional({ maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  deviceId?: string;

  @ApiPropertyOptional({ maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  clientVersion?: string;
}

export class AccessGrantDto {
  @ApiProperty()
  bookId!: string;

  @ApiProperty({ description: 'Active publication version label.' })
  bookVersion!: string;

  @ApiProperty({ example: 'EPUB3' })
  format!: string;

  @ApiProperty({ description: 'Short-lived signed delivery URL (never permanent).' })
  url!: string;

  @ApiProperty({ description: 'ISO-8601 UTC expiry of the signed URL.' })
  expiresAt!: string;

  @ApiProperty({
    type: Object,
    nullable: true,
    description: 'Last non-stale reading locator for resume, if any.',
  })
  resumeLocator!: Record<string, unknown> | null;
}

export class AccessStatusDto {
  @ApiProperty()
  canRead!: boolean;

  @ApiProperty({ nullable: true })
  reason!: string | null;

  @ApiProperty({ nullable: true, description: 'Active version label when readable.' })
  currentVersion!: string | null;
}
