import { ApiProperty } from '@nestjs/swagger';

export class FeedbackCategoryDto {
  @ApiProperty() id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() label!: string;
  @ApiProperty({ nullable: true }) description!: string | null;
  @ApiProperty() displayOrder!: number;
  @ApiProperty() isActive!: boolean;
}

export class FeedbackCategoryListResponseDto {
  @ApiProperty({ type: [FeedbackCategoryDto] }) data!: FeedbackCategoryDto[];
}
