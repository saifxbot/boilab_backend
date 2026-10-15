import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PublishBookDto {
  @ApiPropertyOptional({
    description: 'Version to publish; defaults to the current version.',
  })
  @IsOptional()
  @IsUUID('4')
  versionId?: string;
}

export class UnpublishBookDto {
  @ApiProperty({ maxLength: 1000 })
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  reason!: string;
}

export class ArchiveBookDto {
  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}

export class WorkflowResponseDto {
  @ApiProperty()
  bookId!: string;

  @ApiProperty({ example: 'PUBLISHED' })
  status!: string;

  @ApiProperty({ nullable: true, type: String })
  currentVersionId!: string | null;

  @ApiProperty()
  revision!: number;
}
