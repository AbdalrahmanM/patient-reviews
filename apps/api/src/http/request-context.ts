import type {
  AuthorizationDecision,
  AuthorizationResourceScope,
  CorrelationId,
  VerifiedRequestPrincipal,
} from '@medar/types';
import type { Request } from 'express';

import type { SessionAuthenticationResult } from '../authentication/authentication.service';

export interface CorrelatedRequest extends Request {
  correlationId: CorrelationId;
  requestId: CorrelationId;
}

export interface AuthorizedRequest extends CorrelatedRequest {
  authenticatedSession?: SessionAuthenticationResult;
  authorizationDecision?: AuthorizationDecision;
  authorizationResourceScope: AuthorizationResourceScope | undefined;
  principal: VerifiedRequestPrincipal | undefined;
}
