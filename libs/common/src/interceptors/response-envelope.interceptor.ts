import {
  CallHandler,
  ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import { map, type Observable } from 'rxjs';

@Injectable()
export class ResponseEnvelopeInterceptor<T> implements NestInterceptor<T, unknown> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<unknown> {
    const req = context.switchToHttp().getRequest<{ requestId?: string }>();
    return next.handle().pipe(
      map((body) => {
        if (body === undefined || body === null) return body;
        if (typeof body === 'object' && body && ('data' in body || 'error' in body)) return body;
        return { data: body, meta: { requestId: req.requestId } };
      }),
    );
  }
}
