import { Injectable } from '@nestjs/common';

@Injectable()
export class NotificationsService {
  // FCM delivery adapter boundary.
  // Invalid/unregistered tokens must be deactivated.
  // Payloads contain IDs/deep-link intent only — never protected EPUB URLs or sensitive PII.
}
