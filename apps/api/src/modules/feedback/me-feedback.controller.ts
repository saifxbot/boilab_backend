import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import {
  FeedbackDetailDto,
  FeedbackListResponseDto,
  ListFeedbackQueryDto,
} from './dto/feedback.dto';
import { FeedbackService } from './feedback.service';

@ApiTags('Feedback')
@NoStore()
@Controller('me/feedback')
export class MeFeedbackController {
  constructor(private readonly service: FeedbackService) {}

  @Get()
  @ApiOperation({ summary: 'List the current user feedback submissions' })
  @ApiOkResponse({ type: FeedbackListResponseDto })
  list(
    @CurrentUser() auth: AuthUser,
    @Query() query: ListFeedbackQueryDto,
  ): Promise<FeedbackListResponseDto> {
    return this.service.listMine(auth, query);
  }

  @Get(':feedbackId')
  @ApiOperation({ summary: 'Get a feedback submission with its status history' })
  @ApiOkResponse({ type: FeedbackDetailDto })
  get(
    @CurrentUser() auth: AuthUser,
    @Param('feedbackId', ParseUUIDPipe) feedbackId: string,
  ): Promise<FeedbackDetailDto> {
    return this.service.getMine(auth, feedbackId);
  }
}
