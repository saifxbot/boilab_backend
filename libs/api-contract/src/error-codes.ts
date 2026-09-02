export const ErrorCodes = {
  BadRequest: 'BAD_REQUEST',
  InvalidToken: 'INVALID_TOKEN',
  LoginRequired: 'LOGIN_REQUIRED',
  Forbidden: 'FORBIDDEN',
  InsufficientRole: 'INSUFFICIENT_ROLE',
  NotFound: 'NOT_FOUND',
  Conflict: 'CONFLICT',
  StaleResourceVersion: 'STALE_RESOURCE_VERSION',
  PreconditionRequired: 'PRECONDITION_REQUIRED',
  PayloadTooLarge: 'PAYLOAD_TOO_LARGE',
  ValidationFailed: 'VALIDATION_FAILED',
  RateLimited: 'RATE_LIMITED',
  ServiceUnavailable: 'SERVICE_UNAVAILABLE',
  InternalError: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];
