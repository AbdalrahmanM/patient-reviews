import { describe, expect, it } from 'vitest';

import {
  REDACTED_VALUE,
  createCorrelationId,
  getOrCreateCorrelationId,
  parseCorrelationId,
  redactSensitiveValues,
  toSafeErrorMessage,
} from './index';

describe('security foundation', () => {
  it('redacts sensitive keys recursively without changing safe metadata', () => {
    expect(
      redactSensitiveValues({
        correlationId: 'safe-correlation',
        nested: { phoneNumber: '+900000000000', sessionToken: 'secret' },
      }),
    ).toEqual({
      correlationId: 'safe-correlation',
      nested: { phoneNumber: REDACTED_VALUE, sessionToken: REDACTED_VALUE },
    });
  });

  it('creates platform-random correlation IDs', () => {
    const first = createCorrelationId();
    const second = createCorrelationId();

    expect(first).not.toBe(second);
    expect(parseCorrelationId(first)).toBe(first);
  });

  it('replaces malformed inbound correlation IDs', () => {
    expect(parseCorrelationId('bad')).toBeUndefined();
    expect(getOrCreateCorrelationId('bad')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('does not expose exception internals', () => {
    expect(toSafeErrorMessage(new Error('database password leaked'))).toBe(
      'The operation could not be completed.',
    );
  });
});
