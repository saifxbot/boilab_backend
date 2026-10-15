import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import { Idempotent } from '@app/common/decorators/idempotent.decorator';
import { MinimumRole } from '@app/common/decorators/roles.decorator';
import { AdminBookWorkflowService } from './admin-book-workflow.service';
import {
  ArchiveBookDto,
  PublishBookDto,
  UnpublishBookDto,
  WorkflowResponseDto,
} from './dto/workflow.dto';

type RequestWithId = { requestId?: string };

@ApiTags('Admin Books')
@MinimumRole('ADMIN')
@NoStore()
@Controller('admin/books/:bookId')
export class AdminBookWorkflowController {
  constructor(private readonly service: AdminBookWorkflowService) {}

  @Idempotent()
  @HttpCode(200)
  @Post('publish')
  @ApiOperation({ summary: 'Publish a book (requires a validated version)' })
  @ApiOkResponse({ type: WorkflowResponseDto })
  publish(
    @CurrentUser() auth: AuthUser,
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Body() dto: PublishBookDto,
    @Req() request: RequestWithId,
  ) {
    return this.service.publish(auth, bookId, dto, request.requestId);
  }

  @HttpCode(200)
  @Post('unpublish')
  @ApiOperation({ summary: 'Unpublish a published book' })
  @ApiOkResponse({ type: WorkflowResponseDto })
  unpublish(
    @CurrentUser() auth: AuthUser,
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Body() dto: UnpublishBookDto,
    @Req() request: RequestWithId,
  ) {
    return this.service.unpublish(auth, bookId, dto, request.requestId);
  }

  @HttpCode(200)
  @Post('archive')
  @ApiOperation({ summary: 'Archive a book' })
  @ApiOkResponse({ type: WorkflowResponseDto })
  archive(
    @CurrentUser() auth: AuthUser,
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Body() dto: ArchiveBookDto,
    @Req() request: RequestWithId,
  ) {
    return this.service.archive(auth, bookId, dto, request.requestId);
  }
}
