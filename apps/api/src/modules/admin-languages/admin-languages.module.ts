import { Module } from '@nestjs/common';
import { AdminLanguagesController } from './admin-languages.controller';
import { AdminLanguagesService } from './admin-languages.service';

/**
 * Language administration (REVIEWER read, EDITOR write). Codes are
 * case-insensitive unique; archiving folds into PATCH { isActive: false }.
 */
@Module({
  controllers: [AdminLanguagesController],
  providers: [AdminLanguagesService],
})
export class AdminLanguagesModule {}
