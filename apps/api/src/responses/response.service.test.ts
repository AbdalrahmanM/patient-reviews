import type { ResponseRepository, ResponseSubmissionContext } from '@medar/types';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ResponseService } from './response.service';

const versionReference = '55555555-5555-4555-8555-555555555555';
const context: ResponseSubmissionContext = {
  bindingId: crypto.randomUUID(),
  sourceId: crypto.randomUUID(),
  surveyVersionId: crypto.randomUUID(),
  surveyVersionReference: versionReference,
  questions: [
    {
      code: 'rating',
      id: crypto.randomUUID(),
      options: [],
      ratingValues: [1, 2, 3, 4, 5],
      required: true,
      type: 'RATING',
    },
  ],
};
const body = {
  answers: [{ questionCode: 'rating', ratingValue: 5, type: 'RATING' as const }],
  locale: 'en' as const,
  surveyVersionReference: versionReference,
};

describe('ResponseService', () => {
  let findSubmissionContext: ReturnType<typeof vi.fn<ResponseRepository['findSubmissionContext']>>;
  let persistResponse: ReturnType<typeof vi.fn<ResponseRepository['persistResponse']>>;
  let repository: ResponseRepository;
  let service: ResponseService;
  beforeEach(() => {
    findSubmissionContext = vi.fn(() => Promise.resolve(context));
    persistResponse = vi.fn(() =>
      Promise.resolve({
        outcome: 'CREATED' as const,
        publicReference: crypto.randomUUID(),
        receivedAt: new Date('2026-08-07T08:00:00Z'),
      }),
    );
    repository = {
      findSubmissionContext,
      persistResponse,
      findEvaluation: vi.fn(() => Promise.resolve(undefined)),
      listEvaluations: vi.fn(() => Promise.resolve({ items: [] })),
    };
    service = new ResponseService(repository);
  });
  it('returns only a safe acknowledgement for an anonymous accepted submission', async () => {
    await expect(
      service.submit('qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', crypto.randomUUID(), body),
    ).resolves.toMatchObject({ status: 'ACCEPTED' });
    expect(persistResponse).toHaveBeenCalledOnce();
  });
  it('rejects missing/malformed idempotency before persistence', async () => {
    await expect(
      service.submit('qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', undefined, body),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findSubmissionContext).not.toHaveBeenCalled();
  });
  it('fails unavailable and stale source states safely', async () => {
    findSubmissionContext.mockResolvedValueOnce(undefined);
    await expect(
      service.submit('qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', crypto.randomUUID(), body),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.submit('qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', crypto.randomUUID(), {
        ...body,
        surveyVersionReference: crypto.randomUUID(),
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
  it('maps changed-payload idempotency reuse to conflict', async () => {
    persistResponse.mockResolvedValueOnce({
      outcome: 'IDEMPOTENCY_CONFLICT',
    });
    await expect(
      service.submit('qrs_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', crypto.randomUUID(), body),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
