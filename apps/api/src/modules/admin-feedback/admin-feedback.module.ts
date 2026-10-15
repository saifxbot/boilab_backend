import { Module } from '@nestjs/common';
import { AdminFeedbackController } from './admin-feedback.controller';
import { AdminFeedbackService } from './admin-feedback.service';

/**
 * Feedback moderation queue (REVIEWER read, EDITOR actions). accept/reject/
 * resolve are guarded status transitions that append to feedback_status_history
 * and record audit entries, all transactionally.
 */
@Module({
  controllers: [AdminFeedbackController],
  providers: [AdminFeedbackService],
})
export class AdminFeedbackModule {}
