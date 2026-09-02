import type { JobEnvelope } from '@app/queue/job-envelope';
export interface JobHandler { supports(type: string): boolean; handle(job: JobEnvelope): Promise<void>; }
