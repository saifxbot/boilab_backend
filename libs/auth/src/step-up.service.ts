import { Injectable } from '@nestjs/common';
import type { AuthUser } from './auth-user';

@Injectable()
export class StepUpService {
  isSatisfied(_user: AuthUser): boolean {
    // Cognito MFA / recent-auth confirmation policy will be finalized with the admin auth flow.
    // High-impact Super Admin actions must call this boundary instead of trusting a client flag.
    return false;
  }
}
