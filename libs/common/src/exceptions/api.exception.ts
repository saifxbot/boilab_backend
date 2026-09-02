import { HttpException } from '@nestjs/common';
import type { ErrorCode } from '@app/api-contract/error-codes';

export class ApiException extends HttpException {
  constructor(
    public readonly code: ErrorCode | string,
    message: string,
    status: number,
    public readonly details: unknown[] = [],
  ) {
    super({ code, message, details }, status);
  }
}
