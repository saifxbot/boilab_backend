import { Global, Module } from '@nestjs/common';
import { CognitoTokenVerifierService } from './cognito-token-verifier.service';
import { CognitoUserInfoService } from './cognito-user-info.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { PermissionsGuard } from './permissions.guard';
import { StepUpService } from './step-up.service';
import { StaffContextService } from './staff-context.service';
import { UserContextService } from './user-context.service';

@Global()
@Module({
  providers: [
    CognitoTokenVerifierService,
    CognitoUserInfoService,
    JwtAuthGuard,
    RolesGuard,
    PermissionsGuard,
    StepUpService,
    StaffContextService,
    UserContextService,
  ],
  exports: [
    CognitoTokenVerifierService,
    CognitoUserInfoService,
    JwtAuthGuard,
    RolesGuard,
    PermissionsGuard,
    StepUpService,
    StaffContextService,
    UserContextService,
  ],
})
export class AuthModule {}
