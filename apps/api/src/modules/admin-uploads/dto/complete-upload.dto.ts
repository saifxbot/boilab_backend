import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CompleteUploadDto {
  @ApiPropertyOptional({
    description: 'S3 ETag (or multipart ETag) returned by the PUT.',
    maxLength: 512,
  })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  etag?: string;

  @ApiPropertyOptional({
    description: 'Client-computed SHA-256 (64-character hex) for verification.',
  })
  @IsOptional()
  @Matches(/^[a-f0-9]{64}$/i, {
    message: 'checksumSha256 must be a 64-character hex SHA-256.',
  })
  checksumSha256?: string;
}
