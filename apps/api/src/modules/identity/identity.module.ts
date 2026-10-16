import { Module } from '@nestjs/common';
import { AccountDeletionController } from './account-deletion.controller';
import { AuthController } from './auth.controller';
import { IdentityController } from './identity.controller';
import { IdentityService } from './identity.service';

@Module({
  controllers: [
    IdentityController,
    AuthController,
    AccountDeletionController,
  ],
  providers: [
    IdentityService,
  ],
})
export class IdentityModule {}

/**
 * Identity API surface (API Spec v1.2 "Identity & Profile"):
 *   - GET  /me                    profile sync (+ first-login provisioning)
 *   - PATCH /me                   update allowlisted profile fields
 *   - POST /auth/logout           detach backend session(s)
 *   - POST /me/account-deletion   request deletion (idempotent, grace period)
 *   - GET  /me/account-deletion   current deletion status
 * logout-all, sessions and data-export remain P1/Later.
 */
