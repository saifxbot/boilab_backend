import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import { MinimumRole } from '@app/common/decorators/roles.decorator';
import { AdminBookPreviewSettingsService } from './admin-book-preview-settings.service';
import { UpdatePreviewSettingsDto } from './dto/preview-settings.dto';
import { PreviewSettingsDto } from './dto/preview-settings-response.dto';

type RequestWithId = { requestId?: string };

@ApiTags('Admin Books')
@MinimumRole('REVIEWER')
@NoStore()
@Controller('admin/books/:bookId/preview-settings')
export class AdminBookPreviewSettingsController {
  constructor(
    private readonly service: AdminBookPreviewSettingsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get a book preview settings (defaults if unset)' })
  @ApiOkResponse({ type: PreviewSettingsDto })
  async get(
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<PreviewSettingsDto> {
    const settings = await this.service.get(bookId);
    if (settings.configured) {
      res.setHeader('ETag', `"${settings.revision}"`);
    }
    return settings;
  }

  @MinimumRole('EDITOR')
  @Put()
  @ApiOperation({
    summary: 'Create or replace a book preview settings (If-Match to update)',
  })
  @ApiOkResponse({ type: PreviewSettingsDto })
  async put(
    @CurrentUser() auth: AuthUser,
    @Param('bookId', ParseUUIDPipe) bookId: string,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdatePreviewSettingsDto,
    @Req() request: RequestWithId,
    @Res({ passthrough: true }) res: Response,
  ): Promise<PreviewSettingsDto> {
    const settings = await this.service.upsert(
      auth,
      bookId,
      dto,
      ifMatch,
      request.requestId,
    );
    res.setHeader('ETag', `"${settings.revision}"`);
    return settings;
  }
}
