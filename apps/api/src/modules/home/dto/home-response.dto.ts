import { ApiProperty } from '@nestjs/swagger';
import { BookSummaryDto } from '../../catalog/dto/book-response.dto';

export class HomeGenreRefDto {
  @ApiProperty() id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
}

export class HomeSectionBlockDto {
  @ApiProperty() key!: string;
  @ApiProperty() title!: string;
  @ApiProperty() type!: string;
  @ApiProperty({ type: [BookSummaryDto] }) books!: BookSummaryDto[];
}

export class ContinueReadingItemDto {
  @ApiProperty({ type: BookSummaryDto }) book!: BookSummaryDto;
  @ApiProperty() progressPercentage!: number;
  @ApiProperty({ nullable: true }) lastReadAt!: string | null;
}

export class HomeResponseDto {
  @ApiProperty({ type: [HomeSectionBlockDto] })
  sections!: HomeSectionBlockDto[];
  @ApiProperty({ type: [BookSummaryDto] }) newReleases!: BookSummaryDto[];
  @ApiProperty({ type: [BookSummaryDto] }) popular!: BookSummaryDto[];
  @ApiProperty({ type: [HomeGenreRefDto] }) genres!: HomeGenreRefDto[];
  @ApiProperty({
    type: [ContinueReadingItemDto],
    nullable: true,
    description: 'Present only for authenticated readers.',
  })
  continueReading!: ContinueReadingItemDto[] | null;
}
