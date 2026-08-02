import type {
  AuthorizationDecision,
  AuthorizationResourceScope,
  CorrelationId,
  VerifiedRequestPrincipal,
} from '@medar/types';
import type { Request } from 'express';

export interface CorrelatedRequest extends Request {
  correlationId: CorrelationId;
  requestId: CorrelationId;
}

export interface AuthorizedRequest extends CorrelatedRequest {
  authorizationDecision?: AuthorizationDecision;
  authorizationResourceScope: AuthorizationResourceScope | undefined;
  principal: VerifiedRequestPrincipal | undefined;
}
