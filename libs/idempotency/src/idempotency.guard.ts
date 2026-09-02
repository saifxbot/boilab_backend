import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IDEMPOTENCY_REQUIRED_KEY } from '@app/common/decorators/idempotent.decorator';
import { IdempotencyService } from './idempotency.service';

@Injectable()
export class IdempotencyGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly service: IdempotencyService) {}
  canActivate(context: ExecutionContext) {
    const required = this.reflector.getAllAndOverride<boolean>(IDEMPOTENCY_REQUIRED_KEY, [context.getHandler(), context.getClass()]);
    if (!required) return true;
    const key = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>().headers['idempotency-key'];
    if (!key) throw new HttpException('Idempotency-Key header is required.', HttpStatus.PRECONDITION_REQUIRED);
    this.service.validateKey(key);
    return true;
  }
}
