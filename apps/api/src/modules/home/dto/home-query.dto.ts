import { IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class HomeQueryDto {
  @ApiPropertyOptional({
    description: 'Locale for curated sections; defaults to the shared set.',
    maxLength: 20,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  locale?: string;
}
