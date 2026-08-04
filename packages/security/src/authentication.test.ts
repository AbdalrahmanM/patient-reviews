import { describe, expect, it } from 'vitest';

import {
  authenticationStrengthFromClaims,
  createOpaqueToken,
  createPkceChallenge,
  hashOpaqueToken,
  isValidLocalReturnPath,
  matchesOpaqueTokenHash,
  protectValue,
  unprotectValue,
} from './index';

const syntheticKey = 'c3ludGhldGljLWRldmVsb3BtZW50LWtleS0zMmJ5dGU=';

describe('authentication security primitives', () => {
  it('generates independent high-entropy opaque state, nonce, and session values', () => {
    const values = new Set(Array.from({ length: 64 }, () => createOpaqueToken(32)));
    expect(values.size).toBe(64);
    expect([...values].every((value) => value.length >= 43)).toBe(true);
  });

  it('implements the RFC 7636 S256 example', () => {
    expect(createPkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });

  it('hashes opaque values and compares supplied tokens safely', () => {
    const hash = hashOpaqueToken('synthetic-token');
    expect(hash).toHaveLength(64);
    expect(matchesOpaqueTokenHash('synthetic-token', hash)).toBe(true);
    expect(matchesOpaqueTokenHash('different-token', hash)).toBe(false);
    expect(matchesOpaqueTokenHash('synthetic-token', 'malformed')).toBe(false);
  });

  it('authenticated-encrypts and detects tampering of PKCE verifier persistence', () => {
    const protectedValue = protectValue('synthetic-verifier', syntheticKey);
    expect(protectedValue.ciphertext).not.toContain('synthetic-verifier');
    expect(unprotectValue(protectedValue, syntheticKey)).toBe('synthetic-verifier');
    const tamperedFirstCharacter = protectedValue.authTag.startsWith('A') ? 'B' : 'A';
    expect(() =>
      unprotectValue(
        {
          ...protectedValue,
          authTag: `${tamperedFirstCharacter}${protectedValue.authTag.slice(1)}`,
        },
        syntheticKey,
      ),
    ).toThrow();
  });

  it.each([
    ['//evil.example/path', false],
    ['/\\evil.example/path', false],
    ['/en/staff?next=https://evil.example', false],
    ['/en/staff#fragment', false],
    ['https://evil.example/en/staff', false],
    ['/en/staff', true],
    ['/ar/staff/access-pending', true],
  ])('validates local return path %s', (value, expected) => {
    expect(isValidLocalReturnPath(value)).toBe(expected);
  });

  it('maps only a provider-verified MFA method to MFA strength', () => {
    expect(authenticationStrengthFromClaims({ amr: ['pwd', 'mfa'] })).toBe('MFA');
    expect(authenticationStrengthFromClaims({ amr: ['pwd'] })).toBe('STANDARD');
    expect(authenticationStrengthFromClaims({ acr: 'mfa' })).toBe('STANDARD');
  });
});
