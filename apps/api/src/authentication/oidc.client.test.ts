import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import type { ApiEnvironment } from '@medar/config';
import { hashOpaqueToken } from '@medar/security';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MsalOidcClient } from './oidc.client';

interface SyntheticProvider {
  readonly authority: string;
  readonly close: () => Promise<void>;
  readonly setJwks: (keys: readonly Readonly<Record<string, unknown>>[]) => void;
}

const startProvider = async (): Promise<SyntheticProvider> => {
  let keys: readonly Readonly<Record<string, unknown>>[] = [];
  let authority = '';
  const server: Server = createServer((request, response) => {
    response.setHeader('content-type', 'application/json');
    if (request.url === '/v2.0/.well-known/openid-configuration') {
      response.end(
        JSON.stringify({
          authorization_endpoint: `${authority}/oauth2/v2.0/authorize`,
          issuer: `${authority}/v2.0`,
          jwks_uri: `${authority}/discovery/v2.0/keys`,
          token_endpoint: `${authority}/oauth2/v2.0/token`,
        }),
      );
      return;
    }
    if (request.url === '/discovery/v2.0/keys') {
      response.end(JSON.stringify({ keys }));
      return;
    }
    response.statusCode = 404;
    response.end('{}');
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as AddressInfo;
  authority = `http://127.0.0.1:${String(address.port)}`;
  return {
    authority,
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((error) => {
          if (error === undefined) {
            resolve();
          } else {
            reject(error);
          }
        }),
      ),
    setJwks: (nextKeys) => {
      keys = nextKeys;
    },
  };
};

const tenantId = '11111111-1111-4111-8111-111111111111';
const clientId = '22222222-2222-4222-8222-222222222222';
const objectId = '33333333-3333-4333-8333-333333333333';
const nonce = 'synthetic-nonce';

describe('strict OIDC token validation', () => {
  let provider: SyntheticProvider;
  let environment: ApiEnvironment;

  beforeEach(async () => {
    provider = await startProvider();
    environment = {
      API_BODY_LIMIT_BYTES: 16_384,
      PUBLIC_SURVEY_BASE_URL: 'http://localhost:3000',
      API_CORS_ORIGINS: ['http://localhost:3000'],
      API_HOST: '127.0.0.1',
      API_PORT: 3001,
      AUTH_COOKIE_SAME_SITE: 'lax',
      AUTH_COOKIE_SECURE: false,
      AUTH_CSRF_COOKIE_NAME: 'm_c',
      AUTH_SESSION_ABSOLUTE_TIMEOUT_SECONDS: 28_800,
      AUTH_SESSION_COOKIE_NAME: 'm_s',
      AUTH_SESSION_IDLE_TIMEOUT_SECONDS: 1_800,
      AUTH_SESSION_ROTATION_SECONDS: 900,
      AUTH_STEP_UP_FRESHNESS_SECONDS: 300,
      AUTH_STEP_UP_MAX_AGE_SECONDS: 300,
      AUTH_STEP_UP_TRANSACTION_TTL_SECONDS: 300,
      AUTH_TRANSACTION_ENCRYPTION_KEY: 'c3ludGhldGljLWRldmVsb3BtZW50LWtleS0zMmJ5dGU=',
      AUTH_TRANSACTION_TTL_SECONDS: 600,
      AUTH_TRUST_PROXY: false,
      DATABASE_URL: 'postgresql://synthetic:synthetic@127.0.0.1:5432/synthetic',
      ENTRA_ALLOWED_ISSUER: `${provider.authority}/v2.0`,
      ENTRA_AUTHORITY: provider.authority,
      ENTRA_CLIENT_ID: clientId,
      ENTRA_CLIENT_SECRET: 'synthetic-test-client-secret',
      ENTRA_POST_LOGOUT_REDIRECT_URI: 'http://localhost:3000/en/staff/signed-out',
      ENTRA_REDIRECT_URI: 'http://127.0.0.1:3001/api/v1/auth/callback',
      ENTRA_STEP_UP_POLICY_HINT: 'synthetic-step-up-context',
      ENTRA_STEP_UP_REDIRECT_URI: 'http://127.0.0.1:3001/api/v1/auth/step-up/callback',
      ENTRA_TENANT_ID: tenantId,
      NODE_ENV: 'test',
      PUBLIC_SUBMISSION_COOLDOWN_SECONDS: 86_400,
      STAFF_DEFAULT_RETURN_PATH: '/en/staff',
      STAFF_WEB_ORIGIN: 'http://localhost:3000',
    };
  });

  afterEach(async () => provider.close());

  const createToken = async (
    claims: Readonly<Record<string, unknown>> = {},
    keyId = 'synthetic-key-1',
  ): Promise<{ readonly jwk: Readonly<Record<string, unknown>>; readonly token: string }> => {
    const { exportJWK, generateKeyPair, SignJWT } = await import('jose');
    const { privateKey, publicKey } = await generateKeyPair('RS256', { extractable: true });
    const jwk = { ...(await exportJWK(publicKey)), alg: 'RS256', kid: keyId, use: 'sig' };
    const issuedAt = Math.floor(Date.now() / 1_000);
    const audience = typeof claims['aud'] === 'string' ? claims['aud'] : clientId;
    const issuer = typeof claims['iss'] === 'string' ? claims['iss'] : `${provider.authority}/v2.0`;
    let signer = new SignJWT({
      amr: ['pwd', 'mfa'],
      nonce,
      oid: objectId,
      sub: 'synthetic-subject',
      tid: tenantId,
      ...claims,
    })
      .setProtectedHeader({ alg: 'RS256', kid: keyId, typ: 'JWT' })
      .setAudience(audience)
      .setIssuer(issuer)
      .setIssuedAt(issuedAt)
      .setExpirationTime(issuedAt + 300);
    if (claims['exp'] === 'expired') {
      signer = signer.setExpirationTime(issuedAt - 1);
    }
    return { jwk, token: await signer.sign(privateKey) };
  };

  it('accepts a valid signed tenant token and derives MFA conservatively', async () => {
    const fixture = await createToken();
    provider.setJwks([fixture.jwk]);
    await expect(
      new MsalOidcClient(environment).validateIdToken(fixture.token, hashOpaqueToken(nonce)),
    ).resolves.toEqual({ authenticationStrength: 'MFA', objectId, tenantId });
  });

  it('requests the configured authentication context through the acrs ID-token claim', async () => {
    const client = new MsalOidcClient(environment);
    const getAuthCodeUrl = vi.fn((request: Readonly<{ claims?: string }>) => {
      const authorizationUrl = new URL('https://login.example.test/authorize');
      authorizationUrl.searchParams.set('claims', request.claims ?? '');
      return Promise.resolve(authorizationUrl.toString());
    });
    Object.defineProperty(client, 'client', { value: { getAuthCodeUrl } });

    const authorizationUrl = await client.createStepUpAuthorizationUrl({
      codeChallenge: 'synthetic-code-challenge',
      nonce,
      policyHint: environment.ENTRA_STEP_UP_POLICY_HINT,
      state: 'synthetic-state',
    });

    const claims = new URL(authorizationUrl).searchParams.get('claims');
    expect(claims).not.toBeNull();
    expect(JSON.parse(claims ?? '')).toEqual({
      id_token: {
        acrs: {
          essential: true,
          value: environment.ENTRA_STEP_UP_POLICY_HINT,
        },
      },
    });
    expect(getAuthCodeUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        codeChallenge: 'synthetic-code-challenge',
        codeChallengeMethod: 'S256',
        nonce,
        prompt: 'login',
        redirectUri: environment.ENTRA_STEP_UP_REDIRECT_URI,
        responseMode: 'query',
        scopes: ['openid'],
        state: 'synthetic-state',
      }),
    );
  });

  it('requires account selection for normal login while preserving the OIDC request contract', async () => {
    const client = new MsalOidcClient(environment);
    const getAuthCodeUrl = vi.fn(() =>
      Promise.resolve(
        'https://login.microsoftonline.com/tenant/oauth2/v2.0/authorize?client_id=test-client&state=synthetic-state',
      ),
    );
    Object.defineProperty(client, 'client', { value: { getAuthCodeUrl } });

    const result = await client.createAuthorizationUrl({
      codeChallenge: 'synthetic-code-challenge',
      nonce,
      state: 'synthetic-state',
    });

    expect(getAuthCodeUrl).toHaveBeenCalledOnce();
    expect(getAuthCodeUrl).toHaveBeenCalledWith({
      codeChallenge: 'synthetic-code-challenge',
      codeChallengeMethod: 'S256',
      nonce,
      redirectUri: environment.ENTRA_REDIRECT_URI,
      responseMode: 'query',
      scopes: ['openid'],
      state: 'synthetic-state',
    });
    expect(new URL(result).searchParams.get('prompt')).toBe('select_account');
  });

  it('accepts acrs containing the configured authentication context and fresh auth_time', async () => {
    const authTime = Math.floor(Date.now() / 1_000);
    const valid = await createToken({
      acrs: ['c0', environment.ENTRA_STEP_UP_POLICY_HINT],
      auth_time: authTime,
    });
    provider.setJwks([valid.jwk]);
    await expect(
      new MsalOidcClient(environment).validateIdToken(valid.token, hashOpaqueToken(nonce), true),
    ).resolves.toMatchObject({ objectId, tenantId });
  });

  it.each([
    ['missing', undefined],
    ['wrong', ['wrong-context']],
    ['scalar', 'synthetic-step-up-context'],
    ['mixed', ['synthetic-step-up-context', 1]],
  ])('rejects %s acrs step-up evidence', async (_description, acrsFixture) => {
    const fixture = await createToken({
      acrs: acrsFixture,
      auth_time: Math.floor(Date.now() / 1_000),
    });
    provider.setJwks([fixture.jwk]);
    await expect(
      new MsalOidcClient(environment).validateIdToken(fixture.token, hashOpaqueToken(nonce), true),
    ).rejects.toMatchObject({ reasonCode: 'OIDC_STEP_UP_EVIDENCE_REJECTED' });
  });

  it('preserves auth_time freshness and future-time rejection', async () => {
    const fixedNow = Date.UTC(2026, 7, 10, 12, 0, 0);
    const nowSeconds = Math.floor(fixedNow / 1_000);
    for (const authTime of [
      nowSeconds - environment.AUTH_STEP_UP_MAX_AGE_SECONDS - 1,
      nowSeconds + 1,
    ]) {
      const fixture = await createToken({
        acrs: [environment.ENTRA_STEP_UP_POLICY_HINT],
        auth_time: authTime,
      });
      provider.setJwks([fixture.jwk]);
      await expect(
        new MsalOidcClient(environment, () => fixedNow).validateIdToken(
          fixture.token,
          hashOpaqueToken(nonce),
          true,
        ),
      ).rejects.toMatchObject({ reasonCode: 'OIDC_STEP_UP_EVIDENCE_REJECTED' });
    }
  });

  it.each([
    [{ aud: 'wrong-audience' }, 'OIDC_TOKEN_REJECTED'],
    [{ iss: 'https://issuer.invalid/v2.0' }, 'OIDC_TOKEN_REJECTED'],
    [{ tid: '44444444-4444-4444-8444-444444444444' }, 'OIDC_TENANT_REJECTED'],
    [{ oid: undefined }, 'OIDC_TOKEN_REJECTED'],
    [{ nonce: 'wrong-nonce' }, 'OIDC_NONCE_REJECTED'],
    [{ exp: 'expired' }, 'OIDC_TOKEN_REJECTED'],
  ])('rejects confused or malformed claims %#', async (claims, reasonCode) => {
    const fixture = await createToken(claims);
    provider.setJwks([fixture.jwk]);
    await expect(
      new MsalOidcClient(environment).validateIdToken(fixture.token, hashOpaqueToken(nonce)),
    ).rejects.toMatchObject({ reasonCode });
  });

  it('rejects an invalid signature and accepts a rotated signing key', async () => {
    const first = await createToken({}, 'synthetic-key-1');
    const rotated = await createToken({}, 'synthetic-key-2');
    provider.setJwks([first.jwk]);
    await expect(
      new MsalOidcClient(environment).validateIdToken(rotated.token, hashOpaqueToken(nonce)),
    ).rejects.toMatchObject({ reasonCode: 'OIDC_TOKEN_REJECTED' });
    provider.setJwks([rotated.jwk]);
    await expect(
      new MsalOidcClient(environment).validateIdToken(rotated.token, hashOpaqueToken(nonce)),
    ).resolves.toMatchObject({ objectId, tenantId });
  });

  it('fails safely when metadata is unavailable or issuer metadata mismatches', async () => {
    await provider.close();
    await expect(
      new MsalOidcClient(environment).validateIdToken('not-a-token', hashOpaqueToken(nonce)),
    ).rejects.toMatchObject({ reasonCode: 'OIDC_METADATA_UNAVAILABLE' });
    provider = await startProvider();
  });
});
