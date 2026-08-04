import type { AuthorizationDecisionCode } from '@medar/types';
import { HttpException, HttpStatus } from '@nestjs/common';

export type SafeAuthorizationErrorCode =
  'AUTHENTICATION_REQUIRED' | 'FORBIDDEN' | 'STEP_UP_AUTHENTICATION_REQUIRED';

export class AuthorizationBoundaryException extends HttpException {
  public constructor(
    public readonly safeErrorCode: SafeAuthorizationErrorCode,
    status: HttpStatus.UNAUTHORIZED | HttpStatus.FORBIDDEN,
  ) {
    super('The request is not authorized.', status);
  }
}

export const exceptionForAuthorizationDecision = (
  code: AuthorizationDecisionCode,
): AuthorizationBoundaryException => {
  if (code === 'DENY_NO_PRINCIPAL' || code === 'DENY_USER_NOT_FOUND') {
    return new AuthorizationBoundaryException('AUTHENTICATION_REQUIRED', HttpStatus.UNAUTHORIZED);
  }

  if (code === 'DENY_STEP_UP_REQUIRED') {
    return new AuthorizationBoundaryException(
      'STEP_UP_AUTHENTICATION_REQUIRED',
      HttpStatus.FORBIDDEN,
    );
  }

  return new AuthorizationBoundaryException('FORBIDDEN', HttpStatus.FORBIDDEN);
};
