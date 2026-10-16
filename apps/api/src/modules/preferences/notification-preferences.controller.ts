import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@app/auth/auth-user';
import { NoStore } from '@app/cache/cache-policy.decorator';
import { CurrentUser } from '@app/common/decorators/current-user.decorator';
import {
  NotificationPreferencesDto,
  UpdateNotificationPreferencesDto,
} from './dto/notification-preferences.dto';
import { PreferencesService } from './preferences.service';

@ApiTags('Preferences')
@NoStore()
@Controller('me/notification-preferences')
export class NotificationPreferencesController {
  constructor(private readonly service: PreferencesService) {}

  @Get()
  @ApiOperation({ summary: 'Get per-category notification preferences' })
  @ApiOkResponse({ type: NotificationPreferencesDto })
  get(@CurrentUser() auth: AuthUser): Promise<NotificationPreferencesDto> {
    return this.service.getNotificationPreferences(auth);
  }

  @Put()
  @ApiOperation({ summary: 'Upsert per-category notification preferences' })
  @ApiOkResponse({ type: NotificationPreferencesDto })
  put(
    @CurrentUser() auth: AuthUser,
    @Body() dto: UpdateNotificationPreferencesDto,
  ): Promise<NotificationPreferencesDto> {
    return this.service.updateNotificationPreferences(auth, dto);
  }
}
