import { Module } from '@nestjs/common';
import { FeedbackController } from './feedback.controller';
import { FeedbackService } from './feedback.service';
import { MeFeedbackController } from './me-feedback.controller';

/**
 * Reader translation/content feedback (API spec v1.2 "Feedback & Corrections"):
 *   - GET  /feedback/categories   public controlled issue types
 *   - POST /feedback              submit (idempotent); appends status history
 *   - GET  /me/feedback           list own submissions
 *   - GET  /me/feedback/:id       own submission + status history
 */
@Module({
  controllers: [FeedbackController, MeFeedbackController],
  providers: [FeedbackService],
})
export class FeedbackModule {}
