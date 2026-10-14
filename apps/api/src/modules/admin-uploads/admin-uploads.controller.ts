import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import { Idempotent } from '@app/common/decorators/idempotent.decorator';
import { MinimumRole } from '@app/common/decorators/roles.decorator';
import { AdminUploadsService } from './admin-uploads.service';
import { CompleteUploadDto } from './dto/complete-upload.dto';
import { CreateUploadDto } from './dto/create-upload.dto';
import {
  CompleteUploadResponseDto,
  CreateUploadResponseDto,
  UploadResponseDto,
} from './dto/upload-response.dto';

type RequestWithId = { requestId?: string };

@ApiTags('Admin Uploads')
@MinimumRole('EDITOR')
@NoStore()
@Controller('admin/uploads')
export class AdminUploadsController {
  constructor(private readonly service: AdminUploadsService) {}

  @Idempotent()
  @Post()
  @ApiOperation({
    summary: 'Create a presigned upload to the quarantine prefix',
  })
  @ApiCreatedResponse({ type: CreateUploadResponseDto })
  create(
    @CurrentUser() auth: AuthUser,
    @Req() request: RequestWithId,
    @Body() dto: CreateUploadDto,
  ) {
    return this.service.createUpload(auth, dto, request.requestId);
  }

  @Get(':uploadId')
  @ApiOperation({ summary: 'Get upload status and metadata' })
  @ApiOkResponse({ type: UploadResponseDto })
  get(
    @CurrentUser() auth: AuthUser,
    @Param('uploadId', ParseUUIDPipe) uploadId: string,
  ) {
    return this.service.getUpload(auth, uploadId);
  }

  @Idempotent()
  @HttpCode(202)
  @Post(':uploadId/complete')
  @ApiOperation({
    summary: 'Complete an upload and queue asset validation',
  })
  @ApiAcceptedResponse({ type: CompleteUploadResponseDto })
  complete(
    @CurrentUser() auth: AuthUser,
    @Req() request: RequestWithId,
    @Param('uploadId', ParseUUIDPipe) uploadId: string,
    @Body() dto: CompleteUploadDto,
  ) {
    return this.service.completeUpload(
      auth,
      uploadId,
      dto,
      request.requestId,
    );
  }

  @HttpCode(204)
  @Post(':uploadId/abort')
  @ApiOperation({ summary: 'Abort an upload' })
  @ApiNoContentResponse()
  abort(
    @CurrentUser() auth: AuthUser,
    @Req() request: RequestWithId,
    @Param('uploadId', ParseUUIDPipe) uploadId: string,
  ) {
    return this.service.abortUpload(auth, uploadId, request.requestId);
  }
}
