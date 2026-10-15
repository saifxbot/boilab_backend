import { ApiProperty } from '@nestjs/swagger';

export class FeedbackSummaryDto {
  @ApiProperty() id!: string;
  @ApiProperty() status!: string;
  @ApiProperty() bookId!: string;
  @ApiProperty() bookVersionId!: string;
  @ApiProperty() categoryId!: string;
  @ApiProperty() userId!: string;
  @ApiProperty() selectedText!: string;
  @ApiProperty({ nullable: true }) comment!: string | null;
  @ApiProperty() submittedAt!: string;
  @ApiProperty() revision!: number;
}

export class FeedbackHistoryEntryDto {
  @ApiProperty({ nullable: true }) fromStatus!: string | null;
  @ApiProperty() toStatus!: string;
  @ApiProperty() actorType!: string;
  @ApiProperty({ nullable: true }) note!: string | null;
  @ApiProperty({ nullable: true }) reason!: string | null;
  @ApiProperty() createdAt!: string;
}

export class FeedbackDetailDto extends FeedbackSummaryDto {
  @ApiProperty({ type: Object }) locator!: unknown;
  @ApiProperty({ nullable: true }) suggestedCorrection!: string | null;
  @ApiProperty({ nullable: true }) resolutionNote!: string | null;
  @ApiProperty({ nullable: true }) fixedInVersionId!: string | null;
  @ApiProperty({ nullable: true }) resolvedAt!: string | null;
  @ApiProperty() updatedAt!: string;
  @ApiProperty({ type: [FeedbackHistoryEntryDto] })
  history!: FeedbackHistoryEntryDto[];
}

export class FeedbackListPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class FeedbackListResponseDto {
  @ApiProperty({ type: [FeedbackSummaryDto] }) data!: FeedbackSummaryDto[];
  @ApiProperty({ type: FeedbackListPageDto }) page!: FeedbackListPageDto;
}
