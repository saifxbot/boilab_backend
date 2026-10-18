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
    // Accept one or more app client ids (comma-separated), so distinct public
    // clients — the admin PWA SPA, the Android app, API testing — can all
    // authenticate against the same pool.
    const clientIds = (config.get<string>('COGNITO_CLIENT_ID') ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);

    if (!userPoolId || clientIds.length === 0) {
      this.verifier = undefined;
      return;
    }

    this.verifier = CognitoJwtVerifier.create({
      userPoolId,
      tokenUse: 'access',
      clientId: clientIds.length === 1 ? clientIds[0] : clientIds,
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
        claims: payload,
      };
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired authentication token.',
      );
    }
  }
}