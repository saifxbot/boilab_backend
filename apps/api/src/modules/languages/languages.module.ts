import { Module } from '@nestjs/common';
import { LanguagesController } from './languages.controller';
import { LanguagesService } from './languages.service';

/**
 * Public language reference list (catalog dropdowns). Returns active languages
 * only; administration lives in admin-languages.
 */
@Module({
  controllers: [LanguagesController],
  providers: [LanguagesService],
})
export class LanguagesModule {}
