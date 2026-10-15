import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import { Idempotent } from '@app/common/decorators/idempotent.decorator';
import { MinimumRole } from '@app/common/decorators/roles.decorator';
import { AdminFeedbackService } from './admin-feedback.service';
import { ListFeedbackQueryDto } from './dto/list-feedback-query.dto';
import {
  AcceptFeedbackDto,
  RejectFeedbackDto,
  ResolveFeedbackDto,
} from './dto/feedback-actions.dto';
import {
  FeedbackDetailDto,
  FeedbackListResponseDto,
} from './dto/feedback-response.dto';

type RequestWithId = { requestId?: string };

@ApiTags('Admin Feedback')
@MinimumRole('REVIEWER')
@NoStore()
@Controller('admin/feedback')
export class AdminFeedbackController {
  constructor(private readonly service: AdminFeedbackService) {}

  @Get()
  @ApiOperation({ summary: 'List feedback queue with filters' })
  @ApiOkResponse({ type: FeedbackListResponseDto })
  list(@Query() query: ListFeedbackQueryDto) {
    return this.service.list(query);
  }

  @Get(':feedbackId')
  @ApiOperation({ summary: 'Get feedback detail with status history' })
  @ApiOkResponse({ type: FeedbackDetailDto })
  get(@Param('feedbackId', ParseUUIDPipe) feedbackId: string) {
    return this.service.get(feedbackId);
  }

  @MinimumRole('EDITOR')
  @Idempotent()
  @HttpCode(200)
  @Post(':feedbackId/accept')
  @ApiOperation({ summary: 'Accept feedback for correction' })
  @ApiOkResponse({ type: FeedbackDetailDto })
  accept(
    @CurrentUser() auth: AuthUser,
    @Param('feedbackId', ParseUUIDPipe) feedbackId: string,
    @Body() dto: AcceptFeedbackDto,
    @Req() request: RequestWithId,
  ) {
    return this.service.accept(auth, feedbackId, dto, request.requestId);
  }

  @MinimumRole('EDITOR')
  @Idempotent()
  @HttpCode(200)
  @Post(':feedbackId/reject')
  @ApiOperation({ summary: 'Reject feedback' })
  @ApiOkResponse({ type: FeedbackDetailDto })
  reject(
    @CurrentUser() auth: AuthUser,
    @Param('feedbackId', ParseUUIDPipe) feedbackId: string,
    @Body() dto: RejectFeedbackDto,
    @Req() request: RequestWithId,
  ) {
    return this.service.reject(auth, feedbackId, dto, request.requestId);
  }

  @MinimumRole('EDITOR')
  @Idempotent()
  @HttpCode(200)
  @Post(':feedbackId/resolve')
  @ApiOperation({ summary: 'Resolve accepted feedback' })
  @ApiOkResponse({ type: FeedbackDetailDto })
  resolve(
    @CurrentUser() auth: AuthUser,
    @Param('feedbackId', ParseUUIDPipe) feedbackId: string,
    @Body() dto: ResolveFeedbackDto,
    @Req() request: RequestWithId,
  ) {
    return this.service.resolve(auth, feedbackId, dto, request.requestId);
  }
}
