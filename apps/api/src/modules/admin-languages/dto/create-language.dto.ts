import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLanguageDto {
  @ApiProperty({
    description: 'BCP-47-style language code (case-insensitive unique).',
    example: 'bn',
    maxLength: 16,
  })
  @IsString()
  @Matches(/^[A-Za-z0-9-]{2,16}$/, {
    message: 'code must be 2-16 alphanumeric/hyphen characters.',
  })
  code!: string;

  @ApiProperty({ example: 'Bengali', maxLength: 120 })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ example: 'বাংলা', maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  nativeName?: string;

  @ApiPropertyOptional({ minimum: 0, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  displayOrder?: number;
}
