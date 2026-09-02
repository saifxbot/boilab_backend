import { Injectable } from '@nestjs/common';
import type { JobEnvelope } from '@app/queue/job-envelope';
import type { JobHandler } from '../job-handler';

@Injectable()
export class AnalyticsIngestHandler implements JobHandler {
  supports(_type: string): boolean { return false; }
  async handle(_job: JobEnvelope): Promise<void> {
    // Process allowlisted queued analytics events when P1 is enabled.
  }
}
