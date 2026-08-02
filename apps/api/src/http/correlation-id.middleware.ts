import { getOrCreateCorrelationId } from '@medar/security';
import type { NextFunction, Response } from 'express';

import type { CorrelatedRequest } from './request-context';

export const correlationIdMiddleware = (
  request: CorrelatedRequest,
  response: Response,
  next: NextFunction,
): void => {
  const inboundValue = request.header('x-request-id');
  request.correlationId = getOrCreateCorrelationId(inboundValue);
  response.setHeader('x-request-id', request.correlationId);
  next();
};
