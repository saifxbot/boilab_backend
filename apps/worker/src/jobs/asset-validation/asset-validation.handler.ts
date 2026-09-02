import { Injectable } from '@nestjs/common';
import type { JobEnvelope } from '@app/queue/job-envelope';
import type { JobHandler } from '../job-handler';

@Injectable()
export class AssetValidationHandler implements JobHandler {
  supports(_type: string): boolean { return false; }
  async handle(_job: JobEnvelope): Promise<void> {
    // Run quarantine malware scan + EPUBCheck and persist structured outcome.
  }
}
