import { toSafeErrorMessage } from '@medar/security';
import type { ApiError } from '@medar/types';
import { ArgumentsHost, Catch, HttpException, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';

import { AuthorizationBoundaryException } from '../authorization/authorization.exception';
import {
  ContextConflictException,
  ContextHierarchyException,
  RoomQrAlreadyExistsException,
} from '../qr-sources/context.exception';
import { PublicSubmissionDuplicateWindowException } from '../responses/response.exception';
import { SurveyMachineCodeConflictException } from '../surveys/survey.exception';
import { AdministrationConflictException } from '../users/administration.exception';

import type { CorrelatedRequest } from './request-context';

const errorCodeForException = (exception: unknown, status: number): string => {
  if (exception instanceof AuthorizationBoundaryException) {
    return exception.safeErrorCode;
  }

  if (exception instanceof AdministrationConflictException) {
    return exception.safeErrorCode;
  }

  if (
    exception instanceof ContextConflictException ||
    exception instanceof ContextHierarchyException ||
    exception instanceof RoomQrAlreadyExistsException
  ) {
    return exception.safeErrorCode;
  }

  if (exception instanceof PublicSubmissionDuplicateWindowException) {
    return exception.safeErrorCode;
  }

  if (exception instanceof SurveyMachineCodeConflictException) {
    return exception.safeErrorCode;
  }

  if (status === 404) {
    return 'NOT_FOUND';
  }

  if (status === 400) {
    return 'INVALID_REQUEST';
  }

  if (status === 503) {
    return 'SERVICE_UNAVAILABLE';
  }

  return status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED';
};

@Catch()
export class SafeExceptionFilter implements ExceptionFilter {
  public catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<CorrelatedRequest>();
    const response = context.getResponse<Response>();
    const status = exception instanceof HttpException ? exception.getStatus() : 500;
    const body: ApiError = {
      error: {
        code: errorCodeForException(exception, status),
        correlationId: request.correlationId,
        message:
          status === 400
            ? 'The request could not be validated.'
            : status === 401 || status === 403
              ? 'The request is not authorized.'
              : toSafeErrorMessage(exception),
      },
    };

    if (exception instanceof PublicSubmissionDuplicateWindowException) {
      response.setHeader('Retry-After', String(exception.retryAfterSeconds));
    }

    response.status(status).json(body);
  }
}
