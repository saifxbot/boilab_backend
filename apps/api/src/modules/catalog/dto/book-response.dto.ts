import { ApiProperty } from '@nestjs/swagger';

export class BookPersonRefDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() slug!: string;
}

export class BookTaxonomyRefDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() slug!: string;
}

export class BookSummaryDto {
  @ApiProperty() id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ nullable: true }) subtitle!: string | null;
  @ApiProperty({ type: [BookPersonRefDto] }) authors!: BookPersonRefDto[];
  @ApiProperty({ nullable: true }) coverUrl!: string | null;
  @ApiProperty() readingLanguageId!: string;
  @ApiProperty({ nullable: true }) publishedAt!: string | null;
}

export class BookAccessStateDto {
  @ApiProperty() canRead!: boolean;
  @ApiProperty({
    nullable: true,
    description: 'Reason code when canRead is false (e.g. LOGIN_REQUIRED).',
  })
  reason!: string | null;
  @ApiProperty() previewAvailable!: boolean;
}

export class BookReadingStateDto {
  @ApiProperty({ nullable: true }) libraryStatus!: string | null;
  @ApiProperty({ nullable: true }) progressPercentage!: number | null;
  @ApiProperty({ nullable: true }) lastReadAt!: string | null;
}

export class BookDetailDto {
  @ApiProperty() id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ nullable: true }) subtitle!: string | null;
  @ApiProperty({ nullable: true }) originalTitle!: string | null;
  @ApiProperty() description!: string;
  @ApiProperty() sourceLanguageId!: string;
  @ApiProperty() readingLanguageId!: string;
  @ApiProperty({ nullable: true }) publisherId!: string | null;
  @ApiProperty({ nullable: true }) originalPublicationDate!: string | null;
  @ApiProperty({ nullable: true }) publishedAt!: string | null;
  @ApiProperty({ nullable: true }) currentVersionId!: string | null;
  @ApiProperty({ nullable: true }) coverUrl!: string | null;
  @ApiProperty({ type: [BookPersonRefDto] }) authors!: BookPersonRefDto[];
  @ApiProperty({ type: [BookPersonRefDto] }) translators!: BookPersonRefDto[];
  @ApiProperty({ type: [BookTaxonomyRefDto] }) genres!: BookTaxonomyRefDto[];
  @ApiProperty({ type: [BookTaxonomyRefDto] }) themes!: BookTaxonomyRefDto[];
  @ApiProperty({ type: [BookTaxonomyRefDto] }) moods!: BookTaxonomyRefDto[];
  @ApiProperty({ type: BookAccessStateDto }) accessState!: BookAccessStateDto;
  @ApiProperty({ type: BookReadingStateDto, nullable: true })
  readingState!: BookReadingStateDto | null;
}

export class BookListPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class BookListResponseDto {
  @ApiProperty({ type: [BookSummaryDto] }) data!: BookSummaryDto[];
  @ApiProperty({ type: BookListPageDto }) page!: BookListPageDto;
}

export class BookPreviewDto {
  @ApiProperty() bookId!: string;
  @ApiProperty() enabled!: boolean;
  @ApiProperty({ nullable: true }) mode!: string | null;
  @ApiProperty({ nullable: true }) percentage!: number | null;
  @ApiProperty() sampleAvailable!: boolean;
}

export class PreviewAccessDto {
  @ApiProperty() url!: string;
  @ApiProperty() expiresAt!: string;
  @ApiProperty() mode!: string;
  @ApiProperty({ nullable: true }) percentage!: number | null;
}
