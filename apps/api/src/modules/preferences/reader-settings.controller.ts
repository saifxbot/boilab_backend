import { Body, Controller, Get, Headers, Put, Res } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import { ReaderSettingsDto, UpdateReaderSettingsDto } from './dto/reader-settings.dto';
import { PreferencesService } from './preferences.service';

@ApiTags('Preferences')
@NoStore()
@Controller('me/reader-settings')
export class ReaderSettingsController {
  constructor(private readonly service: PreferencesService) {}

  @Get()
  @ApiOperation({ summary: 'Get reader display settings (defaults if unset)' })
  @ApiOkResponse({ type: ReaderSettingsDto })
  async get(
    @CurrentUser() auth: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ReaderSettingsDto> {
    const settings = await this.service.getReaderSettings(auth);
    res.setHeader('ETag', `"${settings.revision}"`);
    return settings;
  }

  @Put()
  @ApiOperation({
    summary: 'Update reader display settings (If-Match for concurrency)',
  })
  @ApiOkResponse({ type: ReaderSettingsDto })
  async put(
    @CurrentUser() auth: AuthUser,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() dto: UpdateReaderSettingsDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ReaderSettingsDto> {
    const settings = await this.service.updateReaderSettings(auth, dto, ifMatch);
    res.setHeader('ETag', `"${settings.revision}"`);
    return settings;
  }
}
