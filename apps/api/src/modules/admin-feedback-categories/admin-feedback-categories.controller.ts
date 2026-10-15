import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { MinimumRole } from '@app/common/decorators/roles.decorator';
import { AdminFeedbackCategoriesService } from './admin-feedback-categories.service';
import { FeedbackCategoryListResponseDto } from './dto/feedback-category-response.dto';

class ListFeedbackCategoriesQueryDto {
  @ApiPropertyOptional({
    description: 'Include archived categories.',
    default: false,
  })
  @IsOptional()
  @Transform((params: TransformFnParams) => {
    const value: unknown = params.value;
    return value === 'true' || value === true;
  })
  @IsBoolean()
  includeInactive = false;
}

@ApiTags('Admin Feedback Categories')
@MinimumRole('REVIEWER')
@NoStore()
@Controller('admin/feedback-categories')
export class AdminFeedbackCategoriesController {
  constructor(private readonly service: AdminFeedbackCategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'List feedback categories' })
  @ApiOkResponse({ type: FeedbackCategoryListResponseDto })
  list(@Query() query: ListFeedbackCategoriesQueryDto) {
    return this.service.list(query.includeInactive);
  }
}
