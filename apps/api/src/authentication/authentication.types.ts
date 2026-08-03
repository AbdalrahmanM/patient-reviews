import type { AuthenticationStrength, Locale, VerifiedRequestPrincipal } from '@medar/types';

export interface OidcAuthorizationRequest {
  readonly codeChallenge: string;
  readonly nonce: string;
  readonly state: string;
}

export interface StepUpOidcAuthorizationRequest extends OidcAuthorizationRequest {
  readonly policyHint: string;
}

export interface ValidatedOidcIdentity {
  readonly authenticationStrength: Exclude<AuthenticationStrength, 'STEP_UP_VERIFIED'>;
  readonly objectId: string;
  readonly tenantId: string;
}

export interface OidcClientPort {
  createAuthorizationUrl(input: OidcAuthorizationRequest): Promise<string>;
  exchangeAndValidateCode(
    code: string,
    codeVerifier: string,
    expectedNonceHash: string,
  ): Promise<ValidatedOidcIdentity>;
  createStepUpAuthorizationUrl(input: StepUpOidcAuthorizationRequest): Promise<string>;
  exchangeAndValidateStepUpCode(
    code: string,
    codeVerifier: string,
    expectedNonceHash: string,
  ): Promise<ValidatedOidcIdentity>;
  getProviderLogoutUrl(): string;
}

export interface AuthenticatedRequestSession {
  readonly absoluteExpiresAt: Date;
  readonly csrfTokenHash: string;
  readonly locale: Locale;
  readonly principal: VerifiedRequestPrincipal;
  readonly sessionId: string;
}

export class AuthenticationBoundaryError extends Error {
  public constructor(
    public readonly reasonCode: string,
    public readonly locale: Locale = 'tr',
  ) {
    super('Authentication could not be completed.');
    this.name = 'AuthenticationBoundaryError';
  }
}

export const OIDC_CLIENT = Symbol('OIDC_CLIENT');
export const AUTHENTICATION_CLOCK = Symbol('AUTHENTICATION_CLOCK');

export interface AuthenticationClock {
  now(): Date;
}
