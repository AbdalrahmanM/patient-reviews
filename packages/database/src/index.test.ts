import { describe, expect, it, vi } from 'vitest';

import { evaluateDatabaseReadiness } from './index';

describe('database readiness abstraction', () => {
  it('returns true when the minimal readiness operation succeeds', async () => {
    const query = vi.fn<() => Promise<unknown>>().mockResolvedValue([{ '?column?': 1 }]);

    await expect(evaluateDatabaseReadiness(query)).resolves.toBe(true);
    expect(query).toHaveBeenCalledOnce();
  });

  it('returns false without leaking a dependency exception', async () => {
    const query = vi.fn<() => Promise<unknown>>().mockRejectedValue(new Error('private host'));

    await expect(evaluateDatabaseReadiness(query)).resolves.toBe(false);
  });
});
