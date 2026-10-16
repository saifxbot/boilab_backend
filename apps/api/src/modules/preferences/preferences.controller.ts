import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import { PreferencesDto } from './dto/preferences-response.dto';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';
import { PreferencesService } from './preferences.service';

@ApiTags('Preferences')
@NoStore()
@Controller('me/preferences')
export class PreferencesController {
  constructor(private readonly service: PreferencesService) {}

  @Get()
  @ApiOperation({ summary: 'Get the current user taxonomy preferences' })
  @ApiOkResponse({ type: PreferencesDto })
  get(@CurrentUser() auth: AuthUser): Promise<PreferencesDto> {
    return this.service.getPreferences(auth);
  }

  @Put()
  @ApiOperation({
    summary: 'Replace the current user taxonomy preferences (genre/theme/mood)',
  })
  @ApiOkResponse({ type: PreferencesDto })
  put(
    @CurrentUser() auth: AuthUser,
    @Body() dto: UpdatePreferencesDto,
  ): Promise<PreferencesDto> {
    return this.service.updatePreferences(auth, dto);
  }
}
