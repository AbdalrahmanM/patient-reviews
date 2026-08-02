import { getOrCreateCorrelationId } from '@medar/security';
import type { NextFunction, Response } from 'express';

import type { CorrelatedRequest } from './request-context';

export const correlationIdMiddleware = (
  request: CorrelatedRequest,
  response: Response,
  next: NextFunction,
): void => {
  request.requestId = getOrCreateCorrelationId(request.header('x-request-id'));
  request.correlationId = getOrCreateCorrelationId(request.header('x-correlation-id'));
  response.setHeader('x-request-id', request.requestId);
  response.setHeader('x-correlation-id', request.correlationId);
  next();
};
