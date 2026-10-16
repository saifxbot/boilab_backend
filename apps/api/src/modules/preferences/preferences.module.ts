import { Module } from '@nestjs/common';
import { PreferencesController } from './preferences.controller';
import { PreferencesService } from './preferences.service';

/**
 * Reader preferences: taxonomy affinity (genre/theme/mood), reader display
 * settings and per-category notification opt-in. GET/PUT /me/preferences are
 * wired; PUT marks the account's first-time preference selection complete.
 */
@Module({
  controllers: [PreferencesController],
  providers: [PreferencesService],
})
export class PreferencesModule {}
