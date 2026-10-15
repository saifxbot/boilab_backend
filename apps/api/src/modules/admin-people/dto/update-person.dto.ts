import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdatePersonDto {
  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({
    maxLength: 200,
    nullable: true,
    description: 'Pass null to clear.',
  })
  @ValidateIf((_, value) => value !== null)
  @IsOptional()
  @IsString()
  @MaxLength(200)
  sortName?: string | null;

  @ApiPropertyOptional({
    maxLength: 5000,
    nullable: true,
    description: 'Pass null to clear.',
  })
  @ValidateIf((_, value) => value !== null)
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  bio?: string | null;

  @ApiPropertyOptional({
    maxLength: 2048,
    nullable: true,
    description: 'Pass null to clear.',
  })
  @ValidateIf((_, value) => value !== null)
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  website?: string | null;

  @ApiPropertyOptional({
    description: 'Set false to archive, true to restore.',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
