/**
 * Narrow build-time surface for MSAL Node's CommonJS export.
 *
 * MSAL 5.4.3 publishes `types/index.d.cts` as a CommonJS declaration that
 * re-exports its ESM declaration. TypeScript 6 rejects that vendor declaration
 * under Node16 CommonJS emit (TS1479), although the package provides a supported
 * CommonJS runtime export. Keep this contract deliberately smaller than MSAL's
 * public API and remove it when the upstream declaration is compatible.
 */
export interface Configuration {
  readonly auth: {
    readonly authority: string;
    readonly authorityMetadata: string;
    readonly clientId: string;
    readonly clientSecret: string;
  };
  readonly system?: {
    readonly loggerOptions?: {
      readonly loggerCallback: () => void;
      readonly piiLoggingEnabled: false;
    };
  };
}

export interface AuthenticationResult {
  readonly idToken: string;
}

export class ConfidentialClientApplication {
  public constructor(configuration: Configuration);

  public acquireTokenByCode(input: {
    readonly code: string;
    readonly codeVerifier: string;
    readonly redirectUri: string;
    readonly scopes: readonly string[];
  }): Promise<AuthenticationResult>;

  public getAuthCodeUrl(input: {
    readonly claims?: string;
    readonly codeChallenge: string;
    readonly codeChallengeMethod: 'S256';
    readonly nonce: string;
    readonly prompt?: 'login';
    readonly redirectUri: string;
    readonly responseMode: 'query';
    readonly scopes: readonly string[];
    readonly state: string;
  }): Promise<string>;

  public getTokenCache(): {
    deserialize(serializedCache: string): void;
  };
}
