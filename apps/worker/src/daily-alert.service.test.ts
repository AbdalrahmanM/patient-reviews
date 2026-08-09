import type { CaseRepository } from '@medar/types';
import { describe, expect, it, vi } from 'vitest';

import { DailyAlertService } from './daily-alert.service';

describe('DailyAlertService', () => {
  it('passes explicit reporting date and clock to idempotent persistence', async () => {
    const createDailyAlertBatches = vi
      .fn()
      .mockResolvedValue({ batchesCreated: 1, casesIncluded: 2 });
    const repository = { createDailyAlertBatches } as unknown as CaseRepository;
    const service = new DailyAlertService(repository);
    const now = new Date('2026-08-09T21:05:00.000Z');
    await expect(service.generate('2026-08-09', now)).resolves.toEqual({
      batchesCreated: 1,
      casesIncluded: 2,
    });
    expect(createDailyAlertBatches).toHaveBeenCalledWith('2026-08-09', now);
  });
  it('rejects malformed reporting dates without invoking persistence', async () => {
    const createDailyAlertBatches = vi.fn();
    const service = new DailyAlertService({ createDailyAlertBatches } as unknown as CaseRepository);
    await expect(service.generate('09-08-2026')).rejects.toThrow('INVALID_REPORTING_DATE');
    expect(createDailyAlertBatches).not.toHaveBeenCalled();
  });
});
