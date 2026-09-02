import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

@Injectable()
export class ConcurrencyService {
  requireIfMatch(ifMatch?: string): string {
    if (!ifMatch) throw new HttpException('If-Match header is required.', HttpStatus.PRECONDITION_REQUIRED);
    return ifMatch;
  }
  assertMatch(received: string, current: string) {
    if (received !== current) throw new HttpException('Resource version is stale.', HttpStatus.PRECONDITION_FAILED);
  }
}
