import { Type } from 'class-transformer';
import {
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ListAnnotationsQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 50;
}

// --- Bookmarks ---------------------------------------------------------------

export class CreateBookmarkDto {
  @ApiProperty({ type: Object, description: 'Validated Readium locator.' })
  @IsObject()
  locator!: Record<string, unknown>;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  label?: string;
}

export class UpdateBookmarkDto {
  @ApiPropertyOptional({ maxLength: 300, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  label?: string | null;
}

export class BookmarkDto {
  @ApiProperty() id!: string;
  @ApiProperty() bookId!: string;
  @ApiProperty() bookVersionId!: string;
  @ApiProperty({ type: Object }) locator!: Record<string, unknown>;
  @ApiProperty({ nullable: true }) label!: string | null;
  @ApiProperty() locatorStale!: boolean;
  @ApiProperty() revision!: number;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

// --- Highlights --------------------------------------------------------------

export class CreateHighlightDto {
  @ApiProperty({ type: Object, description: 'Validated range locator.' })
  @IsObject()
  locator!: Record<string, unknown>;

  @ApiProperty({ maxLength: 10000, description: 'Bounded selected text.' })
  @IsString()
  @MaxLength(10000)
  selectedText!: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  style?: string;
}

export class UpdateHighlightDto {
  @ApiPropertyOptional({ maxLength: 32, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  style?: string | null;

  @ApiPropertyOptional({ maxLength: 10000 })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  selectedText?: string;
}

export class HighlightDto {
  @ApiProperty() id!: string;
  @ApiProperty() bookId!: string;
  @ApiProperty() bookVersionId!: string;
  @ApiProperty({ type: Object }) locator!: Record<string, unknown>;
  @ApiProperty() selectedText!: string;
  @ApiProperty({ nullable: true }) style!: string | null;
  @ApiProperty() locatorStale!: boolean;
  @ApiProperty() revision!: number;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

export class AnnotationPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class BookmarkListResponseDto {
  @ApiProperty({ type: [BookmarkDto] }) data!: BookmarkDto[];
  @ApiProperty({ type: AnnotationPageDto }) page!: AnnotationPageDto;
}

export class HighlightListResponseDto {
  @ApiProperty({ type: [HighlightDto] }) data!: HighlightDto[];
  @ApiProperty({ type: AnnotationPageDto }) page!: AnnotationPageDto;
}
