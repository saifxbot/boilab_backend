import { Injectable } from '@nestjs/common';
import type { JobEnvelope } from '@app/queue/job-envelope';
import type { JobHandler } from '../job-handler';

@Injectable()
export class UploadCleanupHandler implements JobHandler {
  supports(_type: string): boolean { return false; }
  async handle(_job: JobEnvelope): Promise<void> {
    // Remove expired/incomplete quarantine uploads according to lifecycle policy.
  }
}
