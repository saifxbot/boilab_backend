import { Injectable } from '@nestjs/common';
import type { JobEnvelope } from './job-envelope';

@Injectable()
export class QueueService {
  async publish(_job: JobEnvelope): Promise<void> {
    // SQS adapter will be activated when queue URLs/IAM are provisioned.
    // Messages must be idempotent and safe for at-least-once delivery.
  }
}
