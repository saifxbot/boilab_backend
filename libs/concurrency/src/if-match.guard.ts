import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IF_MATCH_REQUIRED_KEY } from '@app/common/decorators/if-match.decorator';
import { ConcurrencyService } from './concurrency.service';

@Injectable()
export class IfMatchGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly service: ConcurrencyService) {}
  canActivate(context: ExecutionContext) {
    const required = this.reflector.getAllAndOverride<boolean>(IF_MATCH_REQUIRED_KEY, [context.getHandler(), context.getClass()]);
    if (!required) return true;
    const value = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>().headers['if-match'];
    this.service.requireIfMatch(value);
    return true;
  }
}
