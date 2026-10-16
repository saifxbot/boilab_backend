import { Module } from '@nestjs/common';
import { AuthorsController } from '../reader-people/public-people.controller';
import { PublicPeopleService } from '../reader-people/public-people.service';

/**
 * Public author directory. Shares the generic public-person reads in
 * reader-people; this module binds the /authors route surface.
 */
@Module({
  controllers: [AuthorsController],
  providers: [PublicPeopleService],
})
export class AuthorsModule {}
