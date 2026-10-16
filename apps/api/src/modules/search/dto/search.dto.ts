import { Transform, Type, type TransformFnParams } from 'class-transformer';
import { IsIn, IsInt, IsString, Length, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const SEARCH_TYPES = ['all', 'books', 'authors', 'translators'] as const;
export type SearchType = (typeof SEARCH_TYPES)[number];

export class SearchQueryDto {
  @ApiProperty({ minLength: 2, maxLength: 100, description: 'Search query.' })
  @Transform((p: TransformFnParams) => {
    const value: unknown = p.value;
    return typeof value === 'string' ? value.trim() : value;
  })
  @IsString()
  @Length(2, 100)
  q!: string;

  @ApiPropertyOptional({ enum: SEARCH_TYPES, default: 'all' })
  @IsIn(SEARCH_TYPES)
  type: SearchType = 'all';

  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}

export class SearchBookDto {
  @ApiProperty() id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ nullable: true }) subtitle!: string | null;
  @ApiProperty({ nullable: true }) coverUrl!: string | null;
  @ApiProperty({ type: [Object] }) authors!: { id: string; name: string; slug: string }[];
}

export class SearchPersonDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() slug!: string;
}

export class SearchPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class SearchResponseDto {
  @ApiProperty() query!: string;
  @ApiProperty({ enum: SEARCH_TYPES }) type!: string;
  @ApiProperty({ type: [SearchBookDto] }) books!: SearchBookDto[];
  @ApiProperty({ type: [SearchPersonDto] }) authors!: SearchPersonDto[];
  @ApiProperty({ type: [SearchPersonDto] }) translators!: SearchPersonDto[];
  @ApiProperty({
    type: SearchPageDto,
    nullable: true,
    description: 'Pagination for a single-type search; null when type=all.',
  })
  page!: SearchPageDto | null;
}
