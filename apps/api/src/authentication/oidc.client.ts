import { ConfidentialClientApplication, type Configuration } from '@azure/msal-node';
import type { ApiEnvironment } from '@medar/config';
import { authenticationStrengthFromClaims, matchesOpaqueTokenHash } from '@medar/security';

import {
  AuthenticationBoundaryError,
  type OidcAuthorizationRequest,
  type OidcClientPort,
  type StepUpOidcAuthorizationRequest,
  type ValidatedOidcIdentity,
} from './authentication.types';

interface OidcMetadata {
  readonly authorization_endpoint: string;
  readonly issuer: string;
  readonly jwks_uri: string;
  readonly token_endpoint: string;
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const metadataFromUnknown = (value: unknown): OidcMetadata => {
  if (!isRecord(value)) {
    throw new AuthenticationBoundaryError('OIDC_METADATA_INVALID');
  }
  const issuer = value['issuer'];
  const authorizationEndpoint = value['authorization_endpoint'];
  const tokenEndpoint = value['token_endpoint'];
  const jwksUri = value['jwks_uri'];
  if (
    typeof issuer !== 'string' ||
    typeof authorizationEndpoint !== 'string' ||
    typeof tokenEndpoint !== 'string' ||
    typeof jwksUri !== 'string'
  ) {
    throw new AuthenticationBoundaryError('OIDC_METADATA_INVALID');
  }
  return {
    authorization_endpoint: authorizationEndpoint,
    issuer,
    jwks_uri: jwksUri,
    token_endpoint: tokenEndpoint,
  };
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

export class MsalOidcClient implements OidcClientPort {
  private client: ConfidentialClientApplication | undefined;
  private metadata: OidcMetadata | undefined;

  public constructor(
    private readonly environment: ApiEnvironment,
    private readonly now: () => number = Date.now,
  ) {}

  public async createAuthorizationUrl(input: OidcAuthorizationRequest): Promise<string> {
    const client = await this.getClient();
    const authorizationUrl = new URL(
      await client.getAuthCodeUrl({
        codeChallenge: input.codeChallenge,
        codeChallengeMethod: 'S256',
        nonce: input.nonce,
        redirectUri: this.environment.ENTRA_REDIRECT_URI,
        responseMode: 'query',
        scopes: ['openid'],
        state: input.state,
      }),
    );
    authorizationUrl.searchParams.set('prompt', 'select_account');
    return authorizationUrl.toString();
  }

  public async createStepUpAuthorizationUrl(
    input: StepUpOidcAuthorizationRequest,
  ): Promise<string> {
    const client = await this.getClient();
    return client.getAuthCodeUrl({
      claims: JSON.stringify({
        id_token: { acrs: { essential: true, value: input.policyHint } },
      }),
      codeChallenge: input.codeChallenge,
      codeChallengeMethod: 'S256',
      nonce: input.nonce,
      prompt: 'login',
      redirectUri: this.environment.ENTRA_STEP_UP_REDIRECT_URI,
      responseMode: 'query',
      scopes: ['openid'],
      state: input.state,
    });
  }

  public async exchangeAndValidateCode(
    code: string,
    codeVerifier: string,
    expectedNonceHash: string,
  ): Promise<ValidatedOidcIdentity> {
    const client = await this.getClient();
    let idToken = '';
    try {
      const result = await client.acquireTokenByCode({
        code,
        codeVerifier,
        redirectUri: this.environment.ENTRA_REDIRECT_URI,
        scopes: ['openid'],
      });
      idToken = result.idToken;
    } catch (_error: unknown) {
      throw new AuthenticationBoundaryError('OIDC_CODE_EXCHANGE_REJECTED');
    } finally {
      client
        .getTokenCache()
        .deserialize(
          '{"Account":{},"IdToken":{},"AccessToken":{},"RefreshToken":{},"AppMetadata":{}}',
        );
    }
    if (idToken.length === 0) {
      throw new AuthenticationBoundaryError('OIDC_ID_TOKEN_MISSING');
    }
    return this.validateIdToken(idToken, expectedNonceHash);
  }

  public async exchangeAndValidateStepUpCode(
    code: string,
    codeVerifier: string,
    expectedNonceHash: string,
  ): Promise<ValidatedOidcIdentity> {
    const client = await this.getClient();
    let idToken = '';
    try {
      const result = await client.acquireTokenByCode({
        code,
        codeVerifier,
        redirectUri: this.environment.ENTRA_STEP_UP_REDIRECT_URI,
        scopes: ['openid'],
      });
      idToken = result.idToken;
    } catch (_error: unknown) {
      throw new AuthenticationBoundaryError('OIDC_CODE_EXCHANGE_REJECTED');
    } finally {
      client
        .getTokenCache()
        .deserialize(
          '{"Account":{},"IdToken":{},"AccessToken":{},"RefreshToken":{},"AppMetadata":{}}',
        );
    }
    if (idToken.length === 0) {
      throw new AuthenticationBoundaryError('OIDC_ID_TOKEN_MISSING');
    }
    return this.validateIdToken(idToken, expectedNonceHash, true);
  }

  public getProviderLogoutUrl(): string {
    const authority = this.environment.ENTRA_AUTHORITY.replace(/\/$/u, '');
    const url = new URL(`${authority}/oauth2/v2.0/logout`);
    url.searchParams.set(
      'post_logout_redirect_uri',
      this.environment.ENTRA_POST_LOGOUT_REDIRECT_URI,
    );
    return url.toString();
  }

  private async getClient(): Promise<ConfidentialClientApplication> {
    if (this.client !== undefined) {
      return this.client;
    }
    const metadata = await this.getMetadata();
    const configuration: Configuration = {
      auth: {
        authority: this.environment.ENTRA_AUTHORITY,
        authorityMetadata: JSON.stringify(metadata),
        clientId: this.environment.ENTRA_CLIENT_ID,
        clientSecret: this.environment.ENTRA_CLIENT_SECRET,
      },
      system: {
        loggerOptions: {
          loggerCallback: (): void => undefined,
          piiLoggingEnabled: false,
        },
      },
    };
    this.client = new ConfidentialClientApplication(configuration);
    return this.client;
  }

  private async getMetadata(): Promise<OidcMetadata> {
    if (this.metadata !== undefined) {
      return this.metadata;
    }
    const authority = this.environment.ENTRA_AUTHORITY.replace(/\/$/u, '');
    let response: Response;
    try {
      response = await fetch(`${authority}/v2.0/.well-known/openid-configuration`, {
        headers: { accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(5_000),
      });
    } catch (_error: unknown) {
      throw new AuthenticationBoundaryError('OIDC_METADATA_UNAVAILABLE');
    }
    if (!response.ok) {
      throw new AuthenticationBoundaryError('OIDC_METADATA_UNAVAILABLE');
    }
    const metadata = metadataFromUnknown(await response.json());
    const expectedIssuer = this.environment.ENTRA_ALLOWED_ISSUER.replace(/\/$/u, '');
    if (metadata.issuer.replace(/\/$/u, '') !== expectedIssuer) {
      throw new AuthenticationBoundaryError('OIDC_ISSUER_REJECTED');
    }
    const authorityUrl = new URL(authority);
    for (const endpoint of [
      metadata.authorization_endpoint,
      metadata.token_endpoint,
      metadata.jwks_uri,
    ]) {
      const endpointUrl = new URL(endpoint);
      if (
        endpointUrl.origin !== authorityUrl.origin ||
        (this.environment.NODE_ENV === 'production' && endpointUrl.protocol !== 'https:')
      ) {
        throw new AuthenticationBoundaryError('OIDC_METADATA_INVALID');
      }
    }
    this.metadata = metadata;
    return metadata;
  }

  public async validateIdToken(
    idToken: string,
    expectedNonceHash: string,
    requireStepUpEvidence = false,
  ): Promise<ValidatedOidcIdentity> {
    const metadata = await this.getMetadata();
    try {
      const { createRemoteJWKSet, jwtVerify } = await import('jose');
      const result = await jwtVerify(idToken, createRemoteJWKSet(new URL(metadata.jwks_uri)), {
        algorithms: ['RS256'],
        audience: this.environment.ENTRA_CLIENT_ID,
        issuer: this.environment.ENTRA_ALLOWED_ISSUER,
        requiredClaims: ['aud', 'exp', 'iat', 'iss', 'nonce', 'oid', 'sub', 'tid'],
      });
      const tenantId = result.payload['tid'];
      const objectId = result.payload['oid'];
      const nonce = result.payload['nonce'];
      if (
        typeof tenantId !== 'string' ||
        tenantId.toLowerCase() !== this.environment.ENTRA_TENANT_ID.toLowerCase()
      ) {
        throw new AuthenticationBoundaryError('OIDC_TENANT_REJECTED');
      }
      if (typeof objectId !== 'string' || !uuidPattern.test(objectId)) {
        throw new AuthenticationBoundaryError('OIDC_OBJECT_ID_MISSING');
      }
      if (typeof nonce !== 'string' || !matchesOpaqueTokenHash(nonce, expectedNonceHash)) {
        throw new AuthenticationBoundaryError('OIDC_NONCE_REJECTED');
      }
      if (requireStepUpEvidence) {
        const authenticationContexts = result.payload['acrs'];
        const authTime = result.payload['auth_time'];
        const nowSeconds = Math.floor(this.now() / 1_000);
        if (
          !Array.isArray(authenticationContexts) ||
          !authenticationContexts.every((context) => typeof context === 'string') ||
          !authenticationContexts.includes(this.environment.ENTRA_STEP_UP_POLICY_HINT) ||
          typeof authTime !== 'number' ||
          authTime > nowSeconds ||
          nowSeconds - authTime > this.environment.AUTH_STEP_UP_MAX_AGE_SECONDS
        ) {
          throw new AuthenticationBoundaryError('OIDC_STEP_UP_EVIDENCE_REJECTED');
        }
      }
      return {
        authenticationStrength: authenticationStrengthFromClaims(result.payload),
        objectId: objectId.toLowerCase(),
        tenantId: tenantId.toLowerCase(),
      };
    } catch (error: unknown) {
      if (error instanceof AuthenticationBoundaryError) {
        throw error;
      }
      throw new AuthenticationBoundaryError('OIDC_TOKEN_REJECTED');
    }
  }
}
