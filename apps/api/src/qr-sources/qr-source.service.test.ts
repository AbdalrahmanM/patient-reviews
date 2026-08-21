import type { ApiEnvironment } from '@medar/config';
import type { QrSourceRepository, VerifiedRequestPrincipal } from '@medar/types';
import type { ConfigService } from '@nestjs/config';
import { describe, expect, it, type MockedFunction, vi } from 'vitest';

import { QrSourceService, type QrSourceRequestContext } from './qr-source.service';

const principal: VerifiedRequestPrincipal = {
  authenticationStrength: 'STEP_UP_VERIFIED',
  internalUserId: '11111111-1111-4111-8111-111111111111',
  kind: 'VERIFIED_INTERNAL',
};

const context: QrSourceRequestContext = {
  correlationId: 'correlation-test',
  principal,
  requestId: 'request-test',
};

const sourceReference = '22222222-2222-4222-8222-222222222222';
const publicReference = `qrs_${'a'.repeat(43)}`;

interface TestRepository {
  readonly appendQrSourceAudit: MockedFunction<QrSourceRepository['appendQrSourceAudit']>;
  readonly bindSource: MockedFunction<QrSourceRepository['bindSource']>;
  readonly createGovernedContext: MockedFunction<QrSourceRepository['createGovernedContext']>;
  readonly database: QrSourceRepository;
  readonly findPublicRoomLanding: MockedFunction<QrSourceRepository['findPublicRoomLanding']>;
  readonly transitionSource: MockedFunction<QrSourceRepository['transitionSource']>;
  readonly updateGovernedContext: MockedFunction<QrSourceRepository['updateGovernedContext']>;
}

const repository = (): TestRepository => {
  const appendQrSourceAudit = vi.fn<QrSourceRepository['appendQrSourceAudit']>(() =>
    Promise.resolve(),
  );
  const bindSource = vi.fn<QrSourceRepository['bindSource']>(() => Promise.resolve('APPLIED'));
  const transitionSource = vi.fn<QrSourceRepository['transitionSource']>(() =>
    Promise.resolve('APPLIED'),
  );
  const createGovernedContext = vi.fn<QrSourceRepository['createGovernedContext']>(() =>
    Promise.resolve('APPLIED'),
  );
  const updateGovernedContext = vi.fn<QrSourceRepository['updateGovernedContext']>(() =>
    Promise.resolve('APPLIED'),
  );
  const findPublicRoomLanding = vi.fn<QrSourceRepository['findPublicRoomLanding']>(() =>
    Promise.resolve(undefined),
  );
  const database: QrSourceRepository = {
    appendQrSourceAudit,
    bindSource,
    bindBulkRoomSurvey: vi.fn<QrSourceRepository['bindBulkRoomSurvey']>(() =>
      Promise.resolve('APPLIED'),
    ),
    bulkCreateRooms: vi.fn<QrSourceRepository['bulkCreateRooms']>(() => Promise.resolve('APPLIED')),
    bulkProvisionRoomQr: vi.fn<QrSourceRepository['bulkProvisionRoomQr']>(() =>
      Promise.resolve('APPLIED'),
    ),
    assignRoomOwner: vi.fn<QrSourceRepository['assignRoomOwner']>(() => Promise.resolve('APPLIED')),
    createGovernedContext,
    createSource: vi.fn<QrSourceRepository['createSource']>(() => Promise.resolve('APPLIED')),
    findBindingHistory: vi.fn<QrSourceRepository['findBindingHistory']>(() => Promise.resolve([])),
    findCurrentRoomOwner: vi.fn<QrSourceRepository['findCurrentRoomOwner']>(() =>
      Promise.resolve(undefined),
    ),
    findPublicManifest: vi.fn<QrSourceRepository['findPublicManifest']>(() =>
      Promise.resolve(undefined),
    ),
    findPublicRoomLanding,
    findSource: vi.fn<QrSourceRepository['findSource']>(() =>
      Promise.resolve({
        createdAt: new Date('2026-08-04T10:00:00.000Z'),
        machineCode: 'nursing_floor_one',
        publicReference,
        reference: sourceReference,
        status: 'ACTIVE' as const,
        updatedAt: new Date('2026-08-04T10:00:00.000Z'),
        version: 3,
      }),
    ),
    listGovernedContexts: vi.fn<QrSourceRepository['listGovernedContexts']>(() =>
      Promise.resolve([]),
    ),
    listAllGovernedContexts: vi.fn<QrSourceRepository['listAllGovernedContexts']>(() =>
      Promise.resolve([]),
    ),
    listSources: vi.fn<QrSourceRepository['listSources']>(() => Promise.resolve({ items: [] })),
    placeSource: vi.fn<QrSourceRepository['placeSource']>(() => Promise.resolve('APPLIED')),
    previewBulkRooms: vi.fn<QrSourceRepository['previewBulkRooms']>(() =>
      Promise.resolve(undefined),
    ),
    previewBulkRoomQr: vi.fn<QrSourceRepository['previewBulkRoomQr']>(() =>
      Promise.resolve({ rows: [], survey: 'NONE' }),
    ),
    previewBulkRoomSurveyBinding: vi.fn<QrSourceRepository['previewBulkRoomSurveyBinding']>(() =>
      Promise.resolve({
        rows: [],
        survey: 'AVAILABLE',
        surveyVersionReference: crypto.randomUUID(),
      }),
    ),
    removeSources: vi.fn<QrSourceRepository['removeSources']>(() => Promise.resolve('APPLIED')),
    endRoomOwner: vi.fn<QrSourceRepository['endRoomOwner']>(() => Promise.resolve('APPLIED')),
    rotatePublicReference: vi.fn<QrSourceRepository['rotatePublicReference']>(() =>
      Promise.resolve('APPLIED'),
    ),
    transitionSource,
    updateGovernedContext,
    withdrawSurveyVersion: vi.fn<QrSourceRepository['withdrawSurveyVersion']>(() =>
      Promise.resolve('APPLIED'),
    ),
  };
  return {
    appendQrSourceAudit,
    bindSource,
    createGovernedContext,
    database,
    findPublicRoomLanding,
    transitionSource,
    updateGovernedContext,
  };
};

const service = (database: QrSourceRepository): QrSourceService =>
  new QrSourceService(database, {
    getOrThrow: () => 'https://survey.example.test',
  } as unknown as ConfigService<ApiEnvironment, true>);

describe('QR source application service', () => {
  it('uses the stable Room landing URL for governed Room QR details and artifacts', async () => {
    const { database } = repository();
    vi.spyOn(database, 'findSource').mockResolvedValue({
      createdAt: new Date('2026-08-04T10:00:00.000Z'),
      currentPlacement: { contextReference: crypto.randomUUID(), contextType: 'ROOM' },
      machineCode: 'room_301',
      publicReference,
      reference: sourceReference,
      status: 'ACTIVE',
      updatedAt: new Date('2026-08-04T10:00:00.000Z'),
      version: 1,
    });
    await expect(service(database).detail(sourceReference, context)).resolves.toMatchObject({
      canonicalUrl: `https://survey.example.test/p/${publicReference}`,
    });
    const artifact = await service(database).artifact(
      sourceReference,
      { margin: 2, size: 256 },
      'svg',
      context,
    );
    expect(String(artifact.body)).toContain('<svg');
  });

  it('returns only the public Room landing descriptor and fails closed when unavailable', async () => {
    const { database, findPublicRoomLanding } = repository();
    findPublicRoomLanding.mockResolvedValue({
      capabilities: {
        facilityIssue: { state: 'AVAILABLE' },
        survey: { state: 'AVAILABLE' },
      },
      direction: 'rtl',
      display: { building: 'أ', floor: '3', hospital: 'ميدار', room: '303' },
      kind: 'ROOM',
      locale: 'ar',
      publicSourceReference: publicReference,
    });
    await expect(service(database).resolveRoomLanding(publicReference, 'ar')).resolves.toEqual(
      expect.objectContaining({ kind: 'ROOM', locale: 'ar' }),
    );
    findPublicRoomLanding.mockResolvedValue(undefined);
    await expect(service(database).resolveRoomLanding(publicReference, 'en')).rejects.toThrow(
      /unavailable/iu,
    );
  });

  it('generates deterministic bounded SVG containing only the canonical public URL', async () => {
    const { appendQrSourceAudit, database } = repository();
    const sources = service(database);
    const first = await sources.artifact(sourceReference, { margin: 2, size: 256 }, 'svg', context);
    const second = await sources.artifact(
      sourceReference,
      { margin: 2, size: 256 },
      'svg',
      context,
    );
    expect(first.body).toBe(second.body);
    expect(first.type).toBe('image/svg+xml; charset=utf-8');
    expect(first.filename).toBe(`qr-source-${sourceReference}.svg`);
    expect(typeof first.body).toBe('string');
    expect(String(first.body)).toContain('<svg');
    expect(String(first.body)).not.toMatch(
      /<script|foreignObject|\bon\w+=|(?:href|src)=["'](?:https?:|\/\/|data:)/iu,
    );
    expect(String(first.body)).not.toMatch(/patient|staff|token|permission|session/iu);
    expect(appendQrSourceAudit).toHaveBeenCalledTimes(2);
  });

  it('generates PNG through the same fixed canonical payload without changing source state', async () => {
    const { bindSource, database, transitionSource } = repository();
    const artifact = await service(database).artifact(
      sourceReference,
      { margin: 4, size: 128 },
      'png',
      context,
    );
    expect(Buffer.isBuffer(artifact.body)).toBe(true);
    expect(artifact.type).toBe('image/png');
    expect(transitionSource).not.toHaveBeenCalled();
    expect(bindSource).not.toHaveBeenCalled();
  });

  it('audits stale conflicts without retrying unsafe lifecycle commands', async () => {
    const { appendQrSourceAudit, database, transitionSource } = repository();
    transitionSource.mockResolvedValue('CONFLICT');
    await expect(
      service(database).transition(
        sourceReference,
        { expectedVersion: 2, reason: 'ADMINISTRATIVE' },
        'ACTIVE',
        'QR_SOURCE_ACTIVATED',
        context,
      ),
    ).rejects.toThrow(/refresh/iu);
    expect(transitionSource).toHaveBeenCalledTimes(1);
    expect(appendQrSourceAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'QR_SOURCE_CONFLICT_REJECTED',
        outcome: 'DENIED',
        reasonCode: 'STALE_WRITE',
      }),
    );
  });

  it('passes Building context identity and actor evidence to persistence', async () => {
    const { createGovernedContext, database } = repository();
    await service(database).createGovernedContext(
      {
        active: true,
        code: 'building_a',
        nameAr: 'المبنى أ',
        nameEn: 'Building A',
        nameTr: 'A Binası',
        parentReference: '33333333-3333-4333-8333-333333333333',
        type: 'BUILDING',
      },
      context,
    );
    expect(createGovernedContext).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: principal.internalUserId,
        parentReference: '33333333-3333-4333-8333-333333333333',
        type: 'BUILDING',
      }),
    );
  });

  it.each([
    ['INVALID_CONTEXT_PARENT_TYPE', 'INVALID_CONTEXT_PARENT_TYPE'],
    ['CONTEXT_HIERARCHY_CYCLE', 'CONTEXT_HIERARCHY_CYCLE'],
    ['CONTEXT_HAS_ACTIVE_DESCENDANTS', 'CONTEXT_HAS_ACTIVE_DESCENDANTS'],
    ['CONTEXT_HAS_ACTIVE_QR', 'CONTEXT_HAS_ACTIVE_QR'],
    ['CONTEXT_PARENT_INACTIVE', 'CONTEXT_PARENT_INACTIVE'],
    ['STALE_CONTEXT_VERSION', 'STALE_CONTEXT_VERSION'],
  ] as const)('returns the safe typed context error for %s', async (result, safeErrorCode) => {
    const { database, updateGovernedContext } = repository();
    updateGovernedContext.mockResolvedValue(result);
    await expect(
      service(database).updateGovernedContext(
        sourceReference,
        {
          active: true,
          code: 'building_a',
          expectedVersion: 1,
          nameAr: 'المبنى أ',
          nameEn: 'Building A',
          nameTr: 'A Binası',
          parentReference: '33333333-3333-4333-8333-333333333333',
          type: 'BUILDING',
        },
        context,
      ),
    ).rejects.toMatchObject({ safeErrorCode });
  });
});
