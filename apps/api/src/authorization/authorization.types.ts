import type {
  AuthenticationStrength,
  AuthorizationDecision,
  AuthorizationRequirement,
  AuthorizationResourceScope,
  VerifiedRequestPrincipal,
} from '@medar/types';

export interface AuthorizationClock {
  now(): Date;
}

export interface AuthorizationEvaluationContext {
  readonly correlationId: string;
  readonly principal?: VerifiedRequestPrincipal;
  readonly requestId: string;
  readonly requirement: AuthorizationRequirement;
  readonly resourceScope: AuthorizationResourceScope;
  readonly sourceChannel: 'API' | 'STAFF_WEB' | 'WORKER';
}

export interface AuthorizationEvaluationResult extends AuthorizationDecision {
  readonly authenticationStrength?: AuthenticationStrength;
}
