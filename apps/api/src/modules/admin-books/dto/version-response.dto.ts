import { ApiProperty } from '@nestjs/swagger';

export class VersionSummaryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  versionLabel!: string;

  @ApiProperty({ example: 'DRAFT' })
  status!: string;

  @ApiProperty({ example: 'PENDING' })
  validationState!: string;

  @ApiProperty({ example: 'EPUB3' })
  format!: string;

  @ApiProperty({ nullable: true, type: String })
  sourceUploadId!: string | null;

  @ApiProperty()
  createdAt!: string;
}

export class ValidationResultDto {
  @ApiProperty()
  validator!: string;

  @ApiProperty()
  status!: string;

  @ApiProperty({ nullable: true, type: String })
  severity!: string | null;

  @ApiProperty({ nullable: true, type: String })
  message!: string | null;

  @ApiProperty()
  createdAt!: string;
}

export class VersionDetailDto extends VersionSummaryDto {
  @ApiProperty({ nullable: true, type: String })
  changelog!: string | null;

  @ApiProperty({ nullable: true, type: String })
  activatedAt!: string | null;

  @ApiProperty({ nullable: true, type: String })
  publishedAt!: string | null;

  @ApiProperty({ type: [ValidationResultDto] })
  validationResults!: ValidationResultDto[];
}

export class CreateVersionResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  versionLabel!: string;

  @ApiProperty({ example: 'DRAFT' })
  status!: string;

  @ApiProperty({ example: 'PENDING' })
  validationState!: string;
}

export class ValidationRunResponseDto {
  @ApiProperty()
  jobId!: string;

  @ApiProperty({ example: 'QUEUED' })
  status!: string;
}

export class ValidationRunDetailDto {
  @ApiProperty()
  jobId!: string;

  @ApiProperty({ example: 'ASSET_VALIDATION' })
  jobType!: string;

  @ApiProperty({ example: 'QUEUED' })
  status!: string;

  @ApiProperty({ nullable: true, type: String })
  resourceId!: string | null;

  @ApiProperty({ type: [ValidationResultDto] })
  results!: ValidationResultDto[];

  @ApiProperty()
  createdAt!: string;

  @ApiProperty({ nullable: true, type: String })
  completedAt!: string | null;
}

export class AttachAssetResponseDto {
  @ApiProperty()
  assetId!: string;

  @ApiProperty()
  role!: string;

  @ApiProperty()
  isPrimary!: boolean;
}

export class PreviewResponseDto {
  @ApiProperty()
  bookFileId!: string;

  @ApiProperty()
  url!: string;

  @ApiProperty()
  expiresAt!: string;

  @ApiProperty({ example: 'cloudfront' })
  delivery!: string;
}
