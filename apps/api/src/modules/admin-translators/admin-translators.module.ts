import { Module } from '@nestjs/common';
import { AdminTranslatorsController } from '../admin-people/people-admin.controller';
import { PeopleAdminService } from '../admin-people/people-admin.service';

/**
 * Translator administration. Authors and translators share the generic person
 * CRUD (see admin-people); this module binds the translator route surface.
 */
@Module({
  controllers: [AdminTranslatorsController],
  providers: [PeopleAdminService],
})
export class AdminTranslatorsModule {}
