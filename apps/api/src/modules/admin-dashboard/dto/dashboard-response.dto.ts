import { ApiProperty } from '@nestjs/swagger';

export class BooksOverviewDto {
  @ApiProperty() total!: number;
  @ApiProperty({ type: Object, description: 'Count keyed by book status.' })
  byStatus!: Record<string, number>;
}

export class FeedbackOverviewDto {
  @ApiProperty() total!: number;
  @ApiProperty({ description: 'SUBMITTED + UNDER_REVIEW awaiting triage.' })
  openQueue!: number;
  @ApiProperty({ type: Object }) byStatus!: Record<string, number>;
}

export class UsersOverviewDto {
  @ApiProperty() total!: number;
  @ApiProperty() active!: number;
  @ApiProperty() suspended!: number;
  @ApiProperty() newLast7Days!: number;
}

export class JobsOverviewDto {
  @ApiProperty() total!: number;
  @ApiProperty({ description: 'QUEUED + RUNNING + RETRY_SCHEDULED.' })
  active!: number;
  @ApiProperty() failed!: number;
  @ApiProperty({ type: Object }) byStatus!: Record<string, number>;
}

export class AdminDashboardDto {
  @ApiProperty() generatedAt!: string;
  @ApiProperty({ type: BooksOverviewDto }) books!: BooksOverviewDto;
  @ApiProperty({ type: FeedbackOverviewDto }) feedback!: FeedbackOverviewDto;
  @ApiProperty({ type: UsersOverviewDto }) users!: UsersOverviewDto;
  @ApiProperty({ type: JobsOverviewDto }) jobs!: JobsOverviewDto;
}
