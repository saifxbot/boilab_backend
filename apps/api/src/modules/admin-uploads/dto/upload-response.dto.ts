import { ApiProperty } from '@nestjs/swagger';

export class CreateUploadResponseDto {
  @ApiProperty({ description: 'Internal upload identifier.' })
  uploadId!: string;

  @ApiProperty({ description: 'Short-lived presigned S3 PUT URL.' })
  url!: string;

  @ApiProperty({ description: 'ISO-8601 UTC expiry of the presigned URL.' })
  expiresAt!: string;
}

export class UploadResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: 'EPUB' })
  type!: string;

  @ApiProperty({ example: 'book-v1.2.epub' })
  fileName!: string;

  @ApiProperty({ example: 'application/epub+zip' })
  contentType!: string;

  @ApiProperty({ example: 10485760 })
  sizeBytes!: number;

  @ApiProperty({
    example: 'UPLOADING',
    description: 'CREATED | UPLOADING | UPLOADED | PROCESSING | CLEAN | REJECTED | ABORTED | FAILED',
  })
  status!: string;

  @ApiProperty({ nullable: true, type: String })
  checksumSha256!: string | null;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}

export class CompleteUploadResponseDto {
  @ApiProperty()
  uploadId!: string;

  @ApiProperty({ description: 'Queued ASSET_VALIDATION processing job.' })
  jobId!: string;

  @ApiProperty({ example: 'PROCESSING' })
  status!: string;
}
