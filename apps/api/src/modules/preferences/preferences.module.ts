import { Module } from '@nestjs/common';
import { PreferencesController } from './preferences.controller';
import { ReaderSettingsController } from './reader-settings.controller';
import { NotificationPreferencesController } from './notification-preferences.controller';
import { PreferencesService } from './preferences.service';

/**
 * Reader preferences surface (API spec v1.2 §"Preferences & Settings"):
 *   - /me/preferences                taxonomy affinity (MVP)
 *   - /me/reader-settings            reader display settings (P1)
 *   - /me/notification-preferences   per-category toggles (P1)
 */
@Module({
  controllers: [
    PreferencesController,
    ReaderSettingsController,
    NotificationPreferencesController,
  ],
  providers: [PreferencesService],
})
export class PreferencesModule {}
