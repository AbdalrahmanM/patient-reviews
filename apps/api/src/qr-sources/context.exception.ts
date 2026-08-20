import { ConflictException, UnprocessableEntityException } from '@nestjs/common';

export type SafeContextMutationCode =
  | 'CONTEXT_HAS_ACTIVE_DESCENDANTS'
  | 'CONTEXT_HAS_ACTIVE_QR'
  | 'CONTEXT_HIERARCHY_CYCLE'
  | 'CONTEXT_IDENTITY_IMMUTABLE'
  | 'CONTEXT_MACHINE_CODE_CONFLICT'
  | 'CONTEXT_PARENT_INACTIVE'
  | 'CONTEXT_UNAVAILABLE'
  | 'INVALID_CONTEXT_PARENT_TYPE'
  | 'STALE_CONTEXT_VERSION';

export class ContextConflictException extends ConflictException {
  public constructor(public readonly safeErrorCode: SafeContextMutationCode) {
    super('The governed context mutation conflicts with current state.');
  }
}

export class ContextHierarchyException extends UnprocessableEntityException {
  public constructor(public readonly safeErrorCode: SafeContextMutationCode) {
    super('The governed context hierarchy is invalid.');
  }
}
