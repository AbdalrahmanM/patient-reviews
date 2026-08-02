import { toSafeErrorMessage } from '@medar/security';
import type { ApiError } from '@medar/types';
import { ArgumentsHost, Catch, HttpException, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';

import type { CorrelatedRequest } from './request-context';

const errorCodeForStatus = (status: number): string => {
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
        code: errorCodeForStatus(status),
        correlationId: request.correlationId,
        message:
          status === 400 ? 'The request could not be validated.' : toSafeErrorMessage(exception),
      },
    };

    response.status(status).json(body);
  }
}
