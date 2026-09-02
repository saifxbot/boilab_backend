export interface JobEnvelope<T = unknown> {
  jobId: string;
  type: string;
  occurredAt: string;
  attempt: number;
  payload: T;
  correlationId?: string;
}
