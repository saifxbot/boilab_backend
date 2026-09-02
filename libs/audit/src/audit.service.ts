import { Injectable } from '@nestjs/common';

export interface AuditEvent {
  actorId: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  requestId?: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  async record(_event: AuditEvent): Promise<void> {
    // Persist append-only audit data after database design.
    // Never put tokens, signed URLs, full selected book text or secrets in metadata.
  }
}
