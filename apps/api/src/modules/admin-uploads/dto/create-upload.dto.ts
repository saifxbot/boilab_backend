import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const UPLOAD_TYPES = ['EPUB', 'COVER', 'ASSET'] as const;
export type UploadType = (typeof UPLOAD_TYPES)[number];

/** Absolute ceiling; per-type caps are enforced in the service. */
export const MAX_UPLOAD_BYTES = 524_288_000; // 500 MB

export class CreateUploadDto {
  @ApiProperty({ enum: UPLOAD_TYPES, example: 'EPUB' })
  @IsIn(UPLOAD_TYPES)
  type!: UploadType;

  @ApiProperty({ example: 'book-v1.2.epub', maxLength: 255 })
  @IsString()
  @MaxLength(255)
  @Matches(/^[\w .()-]+\.[A-Za-z0-9]+$/, {
    message: 'fileName must be a safe file name with an extension.',
  })
  fileName!: string;

  @ApiProperty({ example: 'application/epub+zip', maxLength: 150 })
  @IsString()
  @MaxLength(150)
  contentType!: string;

  @ApiProperty({ example: 10485760, minimum: 1, maximum: MAX_UPLOAD_BYTES })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_UPLOAD_BYTES)
  sizeBytes!: number;

  @ApiPropertyOptional({
    description: 'Optional client-computed SHA-256 (64-character hex).',
  })
  @IsOptional()
  @Matches(/^[a-f0-9]{64}$/i, {
    message: 'checksumSha256 must be a 64-character hex SHA-256.',
  })
  checksumSha256?: string;
}
