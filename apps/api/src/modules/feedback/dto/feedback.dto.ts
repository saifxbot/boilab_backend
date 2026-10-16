import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const FEEDBACK_ISSUE_TYPES = [
  'TRANSLATION_ERROR',
  'TYPO',
  'GRAMMAR',
  'MISSING_TEXT',
  'PUNCTUATION',
  'FORMATTING',
  'OTHER',
] as const;
export type FeedbackIssueType = (typeof FEEDBACK_ISSUE_TYPES)[number];

export const FEEDBACK_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ACCEPTED',
  'REJECTED',
  'FIXED',
  'RESOLVED',
  'WITHDRAWN',
] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export class CreateFeedbackDto {
  @ApiProperty()
  @IsUUID('4')
  bookId!: string;

  @ApiProperty({ description: 'Publication version label the locator belongs to.' })
  @IsString()
  @MaxLength(64)
  bookVersion!: string;

  @ApiProperty({ type: Object, description: 'Validated Readium locator.' })
  @IsObject()
  locator!: Record<string, unknown>;

  @ApiProperty({ maxLength: 5000, description: 'Bounded selected source text.' })
  @IsString()
  @MaxLength(5000)
  selectedText!: string;

  @ApiProperty({ enum: FEEDBACK_ISSUE_TYPES })
  @IsIn(FEEDBACK_ISSUE_TYPES)
  issueType!: FeedbackIssueType;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  comment?: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  suggestedCorrection?: string;
}

export class ListFeedbackQueryDto {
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

  @ApiPropertyOptional({ enum: FEEDBACK_STATUSES })
  @IsOptional()
  @IsIn(FEEDBACK_STATUSES)
  status?: FeedbackStatus;
}

export class FeedbackCategoryDto {
  @ApiProperty() code!: string;
  @ApiProperty() label!: string;
  @ApiProperty({ nullable: true }) description!: string | null;
  @ApiProperty() displayOrder!: number;
}

export class FeedbackCategoriesResponseDto {
  @ApiProperty({ type: [FeedbackCategoryDto] }) categories!: FeedbackCategoryDto[];
}

export class FeedbackBookRefDto {
  @ApiProperty() id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() slug!: string;
}

export class FeedbackDto {
  @ApiProperty() id!: string;
  @ApiProperty({ type: FeedbackBookRefDto }) book!: FeedbackBookRefDto;
  @ApiProperty() bookVersion!: string;
  @ApiProperty({ enum: FEEDBACK_ISSUE_TYPES }) issueType!: string;
  @ApiProperty({ enum: FEEDBACK_STATUSES }) status!: string;
  @ApiProperty() selectedText!: string;
  @ApiProperty({ nullable: true }) comment!: string | null;
  @ApiProperty({ nullable: true }) suggestedCorrection!: string | null;
  @ApiProperty() submittedAt!: string;
  @ApiProperty() createdAt!: string;
  @ApiProperty() updatedAt!: string;
}

export class FeedbackStatusHistoryEntryDto {
  @ApiProperty({ nullable: true }) fromStatus!: string | null;
  @ApiProperty() toStatus!: string;
  @ApiProperty() actorType!: string;
  @ApiProperty({ nullable: true }) note!: string | null;
  @ApiProperty({ nullable: true }) reason!: string | null;
  @ApiProperty() createdAt!: string;
}

export class FeedbackDetailDto extends FeedbackDto {
  @ApiProperty({ type: Object, description: 'Reported locator.' })
  locator!: Record<string, unknown>;

  @ApiProperty({ type: [FeedbackStatusHistoryEntryDto] })
  statusHistory!: FeedbackStatusHistoryEntryDto[];
}

export class FeedbackPageDto {
  @ApiProperty() number!: number;
  @ApiProperty() limit!: number;
  @ApiProperty() total!: number;
  @ApiProperty() hasNext!: boolean;
}

export class FeedbackListResponseDto {
  @ApiProperty({ type: [FeedbackDto] }) data!: FeedbackDto[];
  @ApiProperty({ type: FeedbackPageDto }) page!: FeedbackPageDto;
}
