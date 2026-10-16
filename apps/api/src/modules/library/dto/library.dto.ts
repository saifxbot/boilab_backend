import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { BookCardDto } from '../book-card.service';

export const LIBRARY_STATUSES = ['SAVED', 'READING', 'FINISHED'] as const;
export type LibraryStatus = (typeof LIBRARY_STATUSES)[number];

export const LIBRARY_SORTS = ['recent', 'opened', 'title'] as const;
export type LibrarySort = (typeof LIBRARY_SORTS)[number];

export class ListLibraryQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;

  @ApiPropertyOptional({ enum: LIBRARY_STATUSES })
  @IsOptional()
  @IsIn(LIBRARY_STATUSES)
  status?: LibraryStatus;

  @ApiPropertyOptional({ enum: LIBRARY_SORTS, default: 'recent' })
  @IsOptional()
  @IsIn(LIBRARY_SORTS)
  sort: LibrarySort = 'recent';
}

export class SetLibraryStatusDto {
  @ApiProperty({ enum: LIBRARY_STATUSES })
  @IsIn(LIBRARY_STATUSES)
  status!: LibraryStatus;
}

export class LibraryProgressDto {
  @ApiProperty({ nullable: true }) percentage!: number | null;
  @ApiProperty({ nullable: true }) lastReadAt!: string | null;
}

export class LibraryItemDto {
  @ApiProperty() book!: BookCardDto;
  @ApiProperty({ enum: LIBRARY_STATUSES }) status!: string;
  @ApiProperty() savedAt!: string;
  @ApiProperty({ nullable: true }) startedAt!: string | null;
  @ApiProperty({ nullable: true }) finishedAt!: string | null;
  @ApiProperty({ nullable: true }) lastOpenedAt!: string | null;
  @ApiProperty({ type: LibraryProgressDto, nullable: true })
  progress!: LibraryProgressDto | null;
}

export class LibraryPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class LibraryListResponseDto {
  @ApiProperty({ type: [LibraryItemDto] }) data!: LibraryItemDto[];
  @ApiProperty({ type: LibraryPageDto }) page!: LibraryPageDto;
}

export class LibraryCountsDto {
  @ApiProperty() saved!: number;
  @ApiProperty() reading!: number;
  @ApiProperty() finished!: number;
  @ApiProperty() total!: number;
}

export class LibrarySummaryDto {
  @ApiProperty({ type: LibraryCountsDto }) counts!: LibraryCountsDto;
  @ApiProperty({ type: [LibraryItemDto] }) recent!: LibraryItemDto[];
}
