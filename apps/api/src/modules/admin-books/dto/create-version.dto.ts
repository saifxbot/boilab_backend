import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateVersionDto {
  @ApiProperty({ example: '1.0', maxLength: 64 })
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  versionLabel!: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  changelog?: string;

  @ApiPropertyOptional({ description: 'Source EPUB upload id (should be CLEAN).' })
  @IsOptional()
  @IsUUID('4')
  sourceUploadId?: string;
}
