import { IsIn, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export const ASSET_ROLES = ['COVER', 'EPUB', 'SUPPLEMENT'] as const;
export type AssetRole = (typeof ASSET_ROLES)[number];

export class AttachAssetDto {
  @ApiProperty({ description: 'A CLEAN (validated) upload to attach.' })
  @IsUUID('4')
  uploadId!: string;

  @ApiProperty({ enum: ASSET_ROLES, example: 'EPUB' })
  @IsIn(ASSET_ROLES)
  role!: AssetRole;
}
