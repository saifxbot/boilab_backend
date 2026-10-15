import { Module } from '@nestjs/common';
import { AdminHomeController } from './admin-home.controller';
import { AdminHomeService } from './admin-home.service';

/**
 * Home-page merchandising (REVIEWER read, EDITOR write): CRUD over home_sections
 * plus PUT /:id/books to replace a section's ordered book list. type/collection
 * consistency is enforced; status changes stamp activated_at/deactivated_at.
 */
@Module({
  controllers: [AdminHomeController],
  providers: [AdminHomeService],
})
export class AdminHomeModule {}
