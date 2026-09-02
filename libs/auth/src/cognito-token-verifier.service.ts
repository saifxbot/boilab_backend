import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import type { AuthUser } from './auth-user';

@Injectable()
export class CognitoTokenVerifierService {
  private readonly verifier?: ReturnType<typeof CognitoJwtVerifier.create>;

  constructor(config: ConfigService) {
    const userPoolId = config.get<string>('COGNITO_USER_POOL_ID')?.trim();
    const clientId = config.get<string>('COGNITO_CLIENT_ID')?.trim();

    if (!userPoolId || !clientId) {
      this.verifier = undefined;
      return;
    }

    this.verifier = CognitoJwtVerifier.create({
      userPoolId,
      tokenUse: 'access',
      clientId,
    });
  }

  async verify(token: string): Promise<AuthUser> {
    if (!this.verifier) {
      throw new ServiceUnavailableException(
        'Authentication service is not configured.',
      );
    }

    try {
      const payload = await this.verifier.verify(token);

      const groupsClaim = payload['cognito:groups'];
      const groups = Array.isArray(groupsClaim)
        ? groupsClaim.map(String)
        : [];

      return {
        sub: payload.sub,
        groups,
        tokenUse: 'access',
        claims: payload as Record<string, unknown>,
      };
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired authentication token.',
      );
    }
  }
}