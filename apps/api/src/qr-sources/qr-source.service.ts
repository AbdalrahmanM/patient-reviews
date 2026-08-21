import { randomUUID } from 'node:crypto';

import type { ApiEnvironment } from '@medar/config';
import type {
  PublicSurveyManifest,
  BulkQrPreview,
  BulkRoomPreview,
  BulkRoomSurveyBindingPreview,
  PublicRoomLandingDescriptor,
  GovernedDistributionContextContract,
  QrSourceBindingContract,
  QrSourceDetailContract,
  QrSourceMutationResult,
  QrSourcePageContract,
  QrSourceRepository,
  SurveyAuditInput,
  VerifiedRequestPrincipal,
  RoomOwnershipContract,
} from '@medar/types';
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import QRCode from 'qrcode';

import { QR_SOURCE_REPOSITORY } from '../database/database.constants';

import {
  ContextConflictException,
  ContextHierarchyException,
  RoomQrAlreadyExistsException,
} from './context.exception';
import {
  assertDistributionContext,
  assertQrSourceMachineCode,
  canonicalPublicSurveyUrl,
  generatePublicSourceReference,
} from './qr-source.domain';
import type {
  BindQrSourceDto,
  AssignRoomOwnerDto,
  BulkRoomDto,
  BulkRoomQrDto,
  BulkRoomSurveyBindingDto,
  CreateQrSourceDto,
  LifecycleTransitionDto,
  ManageDistributionContextDto,
  PlaceQrSourceDto,
  EndRoomOwnerDto,
  QrArtifactQueryDto,
  QrSourceListDto,
  RemoveQrSourcesDto,
  VersionPreconditionDto,
  WithdrawSurveyVersionDto,
} from './qr-source.dto';

export interface QrSourceRequestContext {
  readonly correlationId: string;
  readonly principal: VerifiedRequestPrincipal;
  readonly requestId: string;
}

const audit = (
  context: QrSourceRequestContext,
  action: string,
  targetType: string,
  targetId?: string,
  outcome: SurveyAuditInput['outcome'] = 'SUCCESS',
  reasonCode?: string,
): SurveyAuditInput => ({
  action,
  actorId: context.principal.internalUserId,
  actorType: 'STAFF',
  authenticationStrength: context.principal.authenticationStrength,
  correlationId: context.correlationId,
  eventId: randomUUID(),
  occurredAtUtc: new Date(),
  outcome,
  ...(reasonCode === undefined ? {} : { reasonCode }),
  requestId: context.requestId,
  safeMetadata: { state: outcome === 'SUCCESS' ? 'APPLIED' : 'REJECTED' },
  sourceChannel: 'API',
  ...(targetId === undefined ? {} : { targetId }),
  targetType,
});

const throwForMutation = (result: QrSourceMutationResult): void => {
  if (result === 'APPLIED') return;
  if (result === 'NOT_FOUND') throw new NotFoundException('QR source was not found.');
  if (result === 'VERSION_UNAVAILABLE') {
    throw new ConflictException('The requested published survey version is unavailable.');
  }
  if (result === 'CONTEXT_UNAVAILABLE') {
    throw new ConflictException('The requested governed distribution context is unavailable.');
  }
  if (result === 'ROOM_OWNER_REQUIRED') throw new ContextConflictException(result);
  if (result === 'DUPLICATE') throw new ConflictException('QR source already exists.');
  throw new ConflictException('QR source state changed; refresh and try again.');
};

const throwForContextMutation = (result: QrSourceMutationResult): void => {
  if (result === 'APPLIED') return;
  if (result === 'NOT_FOUND') throw new NotFoundException('Governed context was not found.');
  if (result === 'INVALID_CONTEXT_PARENT_TYPE' || result === 'CONTEXT_HIERARCHY_CYCLE') {
    throw new ContextHierarchyException(result);
  }
  if (result === 'DUPLICATE') {
    throw new ContextConflictException('CONTEXT_MACHINE_CODE_CONFLICT');
  }
  if (
    result === 'CONTEXT_HAS_ACTIVE_DESCENDANTS' ||
    result === 'CONTEXT_HAS_ACTIVE_QR' ||
    result === 'ROOM_HAS_ACTIVE_OWNERSHIP' ||
    result === 'CONTEXT_IDENTITY_IMMUTABLE' ||
    result === 'CONTEXT_PARENT_INACTIVE' ||
    result === 'CONTEXT_UNAVAILABLE' ||
    result === 'STALE_CONTEXT_VERSION'
  ) {
    throw new ContextConflictException(result);
  }
  throw new ContextConflictException('STALE_CONTEXT_VERSION');
};

const throwForOwnershipMutation = (result: QrSourceMutationResult): void => {
  if (result === 'APPLIED') return;
  if (result === 'NOT_FOUND') throw new NotFoundException('Governed Room was not found.');
  if (result === 'INVALID_ROOM_OWNER_TYPE' || result === 'OWNERSHIP_SUBJECT_NOT_ROOM') {
    throw new ContextHierarchyException(result);
  }
  if (
    result === 'CONTEXT_UNAVAILABLE' ||
    result === 'ROOM_OWNER_INACTIVE' ||
    result === 'ROOM_OWNER_REQUIRED' ||
    result === 'ROOM_OWNERSHIP_NOT_FOUND' ||
    result === 'ROOM_OWNERSHIP_OVERLAP' ||
    result === 'STALE_CONTEXT_VERSION'
  )
    throw new ContextConflictException(result);
  throw new ContextConflictException('STALE_CONTEXT_VERSION');
};

@Injectable()
export class QrSourceService {
  readonly #publicBaseUrl: string;

  public constructor(
    @Inject(QR_SOURCE_REPOSITORY) private readonly repository: QrSourceRepository,
    config: ConfigService<ApiEnvironment, true>,
  ) {
    this.#publicBaseUrl = config.getOrThrow('PUBLIC_SURVEY_BASE_URL', { infer: true });
  }

  public async list(
    query: QrSourceListDto,
    context: QrSourceRequestContext,
  ): Promise<QrSourcePageContract> {
    const result = await this.repository.listSources(query);
    await this.repository.appendQrSourceAudit(
      audit(context, 'QR_SOURCE_ADMIN_LIST_ACCESSED', 'QrSource'),
    );
    return result;
  }

  public async governedContexts(
    locale: 'tr' | 'ar' | 'en',
    context: QrSourceRequestContext,
  ): Promise<readonly GovernedDistributionContextContract[]> {
    const result = await this.repository.listGovernedContexts(locale);
    await this.repository.appendQrSourceAudit(
      audit(context, 'QR_DISTRIBUTION_CONTEXT_LIST_ACCESSED', 'GovernedDistributionContext'),
    );
    return result;
  }

  public async allGovernedContexts(
    locale: 'tr' | 'ar' | 'en',
    context: QrSourceRequestContext,
  ): Promise<readonly GovernedDistributionContextContract[]> {
    const result = await this.repository.listAllGovernedContexts(locale);
    await this.repository.appendQrSourceAudit(
      audit(context, 'ORGANIZATION_CONTEXT_LIST_ACCESSED', 'GovernedDistributionContext'),
    );
    return result;
  }

  public async createGovernedContext(
    body: ManageDistributionContextDto,
    context: QrSourceRequestContext,
  ): Promise<{ readonly reference: string }> {
    const reference = randomUUID();
    const result = await this.repository.createGovernedContext({
      active: body.active,
      actorId: context.principal.internalUserId,
      audit: audit(
        context,
        'ORGANIZATION_CONTEXT_CREATED',
        'GovernedDistributionContext',
        reference,
      ),
      code: body.code,
      ...(body.displayCode === undefined ? {} : { displayCode: body.displayCode }),
      nameAr: body.nameAr,
      nameEn: body.nameEn,
      nameTr: body.nameTr,
      ...(body.parentReference === undefined ? {} : { parentReference: body.parentReference }),
      reference,
      type: body.type,
    });
    throwForContextMutation(result);
    return { reference };
  }

  public async previewBulkRooms(
    body: BulkRoomDto,
    context: QrSourceRequestContext,
  ): Promise<BulkRoomPreview> {
    const preview = await this.repository.previewBulkRooms(body.floorReference, body.displayCodes);
    if (preview === undefined) throw new ContextConflictException('CONTEXT_UNAVAILABLE');
    await this.repository.appendQrSourceAudit(
      audit(context, 'BULK_ROOM_PREVIEWED', 'GovernedDistributionContext', body.floorReference),
    );
    return preview;
  }

  public async createBulkRooms(
    body: BulkRoomDto,
    context: QrSourceRequestContext,
  ): Promise<{ readonly created: number; readonly references: readonly string[] }> {
    const references = body.displayCodes.map(() => randomUUID());
    const result = await this.repository.bulkCreateRooms({
      actorId: context.principal.internalUserId,
      audits: references.map((reference) =>
        audit(context, 'ORGANIZATION_CONTEXT_CREATED', 'GovernedDistributionContext', reference),
      ),
      displayCodes: body.displayCodes,
      expectedFloorVersion: body.expectedFloorVersion,
      floorReference: body.floorReference,
      references,
    });
    throwForContextMutation(result);
    return { created: references.length, references };
  }

  public async previewBulkRoomQr(
    body: BulkRoomQrDto,
    context: QrSourceRequestContext,
  ): Promise<BulkQrPreview> {
    const preview = await this.repository.previewBulkRoomQr(
      body.roomReferences,
      body.surveyVersionReference,
    );
    await this.repository.appendQrSourceAudit(audit(context, 'BULK_ROOM_QR_PREVIEWED', 'QrSource'));
    return preview;
  }

  public async provisionBulkRoomQr(
    body: BulkRoomQrDto,
    context: QrSourceRequestContext,
  ): Promise<{
    readonly created: number;
    readonly items: readonly {
      readonly canonicalUrl: string;
      readonly publicReference: string;
      readonly reference: string;
      readonly roomReference: string;
    }[];
  }> {
    const sourceReferences = body.roomReferences.map(() => randomUUID());
    const publicReferences = body.roomReferences.map(() => generatePublicSourceReference());
    const result = await this.repository.bulkProvisionRoomQr({
      actorId: context.principal.internalUserId,
      audits: sourceReferences.map((reference) =>
        audit(context, 'ROOM_QR_PROVISIONED', 'QrSource', reference),
      ),
      createdAt: new Date(),
      publicReferences,
      roomReferences: body.roomReferences,
      sourceReferences,
      ...(body.surveyVersionReference === undefined
        ? {}
        : { surveyVersionReference: body.surveyVersionReference }),
    });
    if (result === 'DUPLICATE') throw new RoomQrAlreadyExistsException();
    throwForMutation(result);
    return {
      created: sourceReferences.length,
      items: sourceReferences.map((reference, index) => {
        const publicReference = publicReferences[index];
        const roomReference = body.roomReferences[index];
        if (publicReference === undefined || roomReference === undefined)
          throw new Error('Bulk QR result is incomplete.');
        return {
          canonicalUrl: `${this.#publicBaseUrl.replace(/\/$/u, '')}/p/${publicReference}`,
          publicReference,
          reference,
          roomReference,
        };
      }),
    };
  }

  public async previewBulkRoomSurveyBinding(
    body: BulkRoomSurveyBindingDto,
    context: QrSourceRequestContext,
  ): Promise<BulkRoomSurveyBindingPreview> {
    const preview = await this.repository.previewBulkRoomSurveyBinding(
      body.roomReferences,
      body.surveyVersionReference,
    );
    await this.repository.appendQrSourceAudit(
      audit(context, 'BULK_ROOM_SURVEY_BINDING_PREVIEWED', 'QrSourceBinding'),
    );
    return preview;
  }

  public async bindBulkRoomSurvey(
    body: BulkRoomSurveyBindingDto,
    context: QrSourceRequestContext,
  ): Promise<{ readonly status: 'APPLIED' }> {
    const result = await this.repository.bindBulkRoomSurvey({
      actorId: context.principal.internalUserId,
      audits: body.roomReferences.map((roomReference) =>
        audit(context, 'ROOM_SURVEY_BOUND', 'GovernedDistributionContext', roomReference),
      ),
      confirmReplacements: body.confirmReplacements,
      effectiveFrom: new Date(),
      roomReferences: body.roomReferences,
      surveyVersionReference: body.surveyVersionReference,
    });
    throwForMutation(result);
    return { status: 'APPLIED' };
  }

  public async updateGovernedContext(
    reference: string,
    body: ManageDistributionContextDto,
    context: QrSourceRequestContext,
  ): Promise<void> {
    const result = await this.repository.updateGovernedContext({
      active: body.active,
      actorId: context.principal.internalUserId,
      audit: audit(
        context,
        body.active ? 'ORGANIZATION_CONTEXT_UPDATED' : 'ORGANIZATION_CONTEXT_DEACTIVATED',
        'GovernedDistributionContext',
        reference,
      ),
      code: body.code,
      ...(body.displayCode === undefined ? {} : { displayCode: body.displayCode }),
      ...(body.expectedVersion === undefined ? {} : { expectedVersion: body.expectedVersion }),
      nameAr: body.nameAr,
      nameEn: body.nameEn,
      nameTr: body.nameTr,
      ...(body.parentReference === undefined ? {} : { parentReference: body.parentReference }),
      reference,
      type: body.type,
    });
    throwForContextMutation(result);
  }

  public async currentRoomOwner(
    reference: string,
    locale: 'tr' | 'ar' | 'en',
  ): Promise<RoomOwnershipContract | null> {
    return (await this.repository.findCurrentRoomOwner(reference, locale)) ?? null;
  }

  public async assignRoomOwner(
    reference: string,
    body: AssignRoomOwnerDto,
    context: QrSourceRequestContext,
  ): Promise<void> {
    const result = await this.repository.assignRoomOwner({
      actorId: context.principal.internalUserId,
      audit: audit(context, 'ROOM_OWNERSHIP_ASSIGNED', 'GovernedDistributionContext', reference),
      changedAt: new Date(body.effectiveFrom),
      expectedContextVersion: body.expectedVersion,
      ownerReference: body.ownerReference,
      reason: body.reason,
      roomReference: reference,
    });
    throwForOwnershipMutation(result);
  }

  public async endRoomOwner(
    reference: string,
    body: EndRoomOwnerDto,
    context: QrSourceRequestContext,
  ): Promise<void> {
    const result = await this.repository.endRoomOwner({
      actorId: context.principal.internalUserId,
      audit: audit(context, 'ROOM_OWNERSHIP_ENDED', 'GovernedDistributionContext', reference),
      changedAt: new Date(body.effectiveTo),
      expectedContextVersion: body.expectedVersion,
      reason: body.reason,
      roomReference: reference,
    });
    throwForOwnershipMutation(result);
  }

  public async detail(
    reference: string,
    context: QrSourceRequestContext,
  ): Promise<QrSourceDetailContract & { readonly canonicalUrl: string }> {
    const source = await this.repository.findSource(reference);
    if (source === undefined) throw new NotFoundException('QR source was not found.');
    await this.repository.appendQrSourceAudit(
      audit(context, 'QR_SOURCE_VIEWED', 'QrSource', reference),
    );
    return {
      ...source,
      canonicalUrl: canonicalPublicSurveyUrl(
        this.#publicBaseUrl,
        source.publicReference,
        source.currentPlacement?.contextType === 'ROOM',
      ),
    };
  }

  public async bindingHistory(
    reference: string,
    context: QrSourceRequestContext,
  ): Promise<readonly QrSourceBindingContract[]> {
    const bindings = await this.repository.findBindingHistory(reference);
    if (bindings === undefined) throw new NotFoundException('QR source was not found.');
    await this.repository.appendQrSourceAudit(
      audit(context, 'QR_SOURCE_VIEWED', 'QrSource', reference),
    );
    return bindings;
  }

  public async create(
    body: CreateQrSourceDto,
    context: QrSourceRequestContext,
  ): Promise<{
    readonly canonicalUrl: string;
    readonly publicReference: string;
    readonly reference: string;
    readonly status: 'INACTIVE';
  }> {
    assertQrSourceMachineCode(body.machineCode);
    const reference = randomUUID();
    const publicReference = generatePublicSourceReference();
    const result = await this.repository.createSource({
      administrationReference: reference,
      audit: audit(context, 'QR_SOURCE_CREATED', 'QrSource', reference),
      createdAt: new Date(),
      createdById: context.principal.internalUserId,
      machineCode: body.machineCode,
      publicReference,
    });
    throwForMutation(result);
    return {
      canonicalUrl: canonicalPublicSurveyUrl(this.#publicBaseUrl, publicReference),
      publicReference,
      reference,
      status: 'INACTIVE' as const,
    };
  }

  public async removeSources(
    body: RemoveQrSourcesDto,
    context: QrSourceRequestContext,
  ): Promise<void> {
    const removedAt = new Date();
    const result = await this.repository.removeSources({
      audits: body.sources.map((source) =>
        audit(context, 'QR_SOURCE_GOVERNED_REMOVAL_COMPLETED', 'QrSource', source.reference),
      ),
      expectedVersions: Object.fromEntries(
        body.sources.map((source) => [source.reference, source.expectedVersion]),
      ),
      modifiedById: context.principal.internalUserId,
      removedAt,
      sourceReferences: body.sources.map((source) => source.reference),
    });
    throwForMutation(result);
  }

  public async bind(
    reference: string,
    body: BindQrSourceDto,
    context: QrSourceRequestContext,
  ): Promise<void> {
    assertDistributionContext(body.context);
    const existing = await this.repository.findBindingHistory(reference);
    if (existing === undefined) throw new NotFoundException('QR source was not found.');
    const action = existing.length === 0 ? 'QR_SOURCE_BOUND' : 'QR_SOURCE_REBOUND';
    const result = await this.repository.bindSource({
      audit: audit(context, action, 'QrSource', reference),
      context: body.context,
      createdById: context.principal.internalUserId,
      effectiveFrom: new Date(),
      expectedVersion: body.expectedVersion,
      reason: body.reason,
      sourceReference: reference,
      surveyVersionReference: body.surveyVersionReference,
    });
    await this.handleConflict(result, context, action, reference);
  }

  public async place(
    reference: string,
    body: PlaceQrSourceDto,
    context: QrSourceRequestContext,
  ): Promise<void> {
    const result = await this.repository.placeSource({
      audit: audit(context, 'QR_SOURCE_PLACED', 'QrSource', reference),
      contextReference: body.contextReference,
      createdById: context.principal.internalUserId,
      effectiveFrom: new Date(),
      expectedVersion: body.expectedVersion,
      sourceReference: reference,
    });
    await this.handleConflict(result, context, 'QR_SOURCE_PLACED', reference);
  }

  public async transition(
    reference: string,
    body: LifecycleTransitionDto,
    targetStatus: 'ACTIVE' | 'SUSPENDED' | 'RETIRED',
    action: string,
    context: QrSourceRequestContext,
  ): Promise<void> {
    const result = await this.repository.transitionSource({
      audit: audit(context, action, 'QrSource', reference),
      expectedVersion: body.expectedVersion,
      modifiedAt: new Date(),
      modifiedById: context.principal.internalUserId,
      reason: body.reason,
      sourceReference: reference,
      targetStatus,
    });
    await this.handleConflict(result, context, action, reference);
  }

  public async rotate(
    reference: string,
    body: VersionPreconditionDto,
    context: QrSourceRequestContext,
  ): Promise<{ readonly canonicalUrl: string; readonly publicReference: string }> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const newPublicReference = generatePublicSourceReference();
      const result = await this.repository.rotatePublicReference({
        audit: audit(context, 'QR_SOURCE_PUBLIC_REFERENCE_ROTATED', 'QrSource', reference),
        expectedVersion: body.expectedVersion,
        modifiedAt: new Date(),
        modifiedById: context.principal.internalUserId,
        newPublicReference,
        sourceReference: reference,
      });
      if (result === 'DUPLICATE') continue;
      await this.handleConflict(result, context, 'QR_SOURCE_PUBLIC_REFERENCE_ROTATED', reference);
      return {
        canonicalUrl: canonicalPublicSurveyUrl(this.#publicBaseUrl, newPublicReference),
        publicReference: newPublicReference,
      };
    }
    throw new ServiceUnavailableException('A source reference could not be generated.');
  }

  public async artifact(
    reference: string,
    query: QrArtifactQueryDto,
    format: 'svg' | 'png',
    context: QrSourceRequestContext,
  ): Promise<{ readonly body: Buffer | string; readonly filename: string; readonly type: string }> {
    const source = await this.repository.findSource(reference);
    if (source === undefined) throw new NotFoundException('QR source was not found.');
    const url = canonicalPublicSurveyUrl(
      this.#publicBaseUrl,
      source.publicReference,
      source.currentPlacement?.contextType === 'ROOM',
    );
    const options = { errorCorrectionLevel: 'M' as const, margin: query.margin, width: query.size };
    const body =
      format === 'svg'
        ? await QRCode.toString(url, { ...options, type: 'svg' })
        : await QRCode.toBuffer(url, { ...options, type: 'png' });
    if (
      format === 'svg' &&
      /<script|foreignObject|\bon\w+=|(?:href|src)=["'](?:https?:|\/\/|data:)/i.test(body as string)
    ) {
      throw new ServiceUnavailableException('QR artifact generation failed.');
    }
    await this.repository.appendQrSourceAudit(
      audit(context, 'QR_SOURCE_ARTIFACT_GENERATED', 'QrSource', reference),
    );
    return {
      body,
      filename: `qr-source-${reference}.${format}`,
      type: format === 'svg' ? 'image/svg+xml; charset=utf-8' : 'image/png',
    };
  }

  public async resolve(
    publicReference: string,
    locale: 'tr' | 'ar' | 'en',
  ): Promise<PublicSurveyManifest> {
    const manifest = await this.repository.findPublicManifest(publicReference, locale);
    if (manifest === undefined) throw new NotFoundException('Survey source is unavailable.');
    return manifest;
  }

  public async resolveRoomLanding(
    publicReference: string,
    locale: 'tr' | 'ar' | 'en',
  ): Promise<PublicRoomLandingDescriptor> {
    const descriptor = await this.repository.findPublicRoomLanding(publicReference, locale);
    if (descriptor === undefined) throw new NotFoundException('Service point is unavailable.');
    return descriptor;
  }

  public async withdraw(
    versionReference: string,
    body: WithdrawSurveyVersionDto,
    context: QrSourceRequestContext,
  ): Promise<void> {
    const result = await this.repository.withdrawSurveyVersion({
      audit: audit(context, 'SURVEY_VERSION_WITHDRAWN', 'SurveyVersion', versionReference),
      bindingsAudit: audit(
        context,
        'QR_BINDINGS_UNAVAILABLE_AFTER_WITHDRAWAL',
        'SurveyVersion',
        versionReference,
      ),
      expectedVersion: body.expectedVersion,
      ...(body.note === undefined ? {} : { note: body.note }),
      versionReference,
      withdrawnAt: new Date(),
    });
    await this.handleConflict(result, context, 'SURVEY_VERSION_WITHDRAWN', versionReference);
  }

  private async handleConflict(
    result: QrSourceMutationResult,
    context: QrSourceRequestContext,
    attemptedAction: string,
    reference: string,
  ): Promise<void> {
    if (result === 'CONFLICT') {
      await this.repository.appendQrSourceAudit({
        ...audit(
          context,
          'QR_SOURCE_CONFLICT_REJECTED',
          'QrSource',
          reference,
          'DENIED',
          'STALE_WRITE',
        ),
        safeMetadata: { attemptedAction, state: 'REJECTED' },
      });
    }
    throwForMutation(result);
  }
}
