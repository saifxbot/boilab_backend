import { Module } from '@nestjs/common';
import { TranslatorsController } from '../reader-people/public-people.controller';
import { PublicPeopleService } from '../reader-people/public-people.service';

/**
 * Public translator directory. Shares the generic public-person reads in
 * reader-people; this module binds the /translators route surface.
 */
@Module({
  controllers: [TranslatorsController],
  providers: [PublicPeopleService],
})
export class TranslatorsModule {}
