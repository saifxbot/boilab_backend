import { Module } from '@nestjs/common';
import { AdminFeedbackCategoriesController } from './admin-feedback-categories.controller';
import { AdminFeedbackCategoriesService } from './admin-feedback-categories.service';

/**
 * Feedback category reference list (REVIEWER+). Read-only in MVP; full CRUD is
 * reserved for a later phase.
 */
@Module({
  controllers: [AdminFeedbackCategoriesController],
  providers: [AdminFeedbackCategoriesService],
})
export class AdminFeedbackCategoriesModule {}
