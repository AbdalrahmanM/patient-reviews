import type { CorrelationId } from '@medar/types';
import type { Request } from 'express';

export interface CorrelatedRequest extends Request {
  correlationId: CorrelationId;
}
