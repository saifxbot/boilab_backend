import { Injectable } from '@nestjs/common';
import type { JobEnvelope } from '@app/queue/job-envelope';
import type { JobHandler } from '../job-handler';

@Injectable()
export class ScheduledPublishingHandler implements JobHandler {
  supports(_type: string): boolean { return false; }
  async handle(_job: JobEnvelope): Promise<void> {
    // Execute durable future publish/unpublish jobs.
  }
}
