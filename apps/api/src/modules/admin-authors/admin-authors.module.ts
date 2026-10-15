import { Module } from '@nestjs/common';
import { AdminAuthorsController } from '../admin-people/people-admin.controller';
import { PeopleAdminService } from '../admin-people/people-admin.service';

/**
 * Author administration. Authors and translators share the generic person CRUD
 * (see admin-people); this module binds the author route surface.
 */
@Module({
  controllers: [AdminAuthorsController],
  providers: [PeopleAdminService],
})
export class AdminAuthorsModule {}
