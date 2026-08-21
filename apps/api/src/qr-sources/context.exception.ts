import { ConflictException, UnprocessableEntityException } from '@nestjs/common';

export type SafeContextMutationCode =
  | 'CONTEXT_HAS_ACTIVE_DESCENDANTS'
  | 'CONTEXT_HAS_ACTIVE_QR'
  | 'ROOM_HAS_ACTIVE_OWNERSHIP'
  | 'CONTEXT_HIERARCHY_CYCLE'
  | 'CONTEXT_IDENTITY_IMMUTABLE'
  | 'CONTEXT_MACHINE_CODE_CONFLICT'
  | 'CONTEXT_PARENT_INACTIVE'
  | 'CONTEXT_UNAVAILABLE'
  | 'INVALID_CONTEXT_PARENT_TYPE'
  | 'INVALID_ROOM_OWNER_TYPE'
  | 'ROOM_OWNER_INACTIVE'
  | 'ROOM_OWNER_REQUIRED'
  | 'ROOM_OWNERSHIP_NOT_FOUND'
  | 'ROOM_OWNERSHIP_OVERLAP'
  | 'OWNERSHIP_SUBJECT_NOT_ROOM'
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

export class RoomQrAlreadyExistsException extends ConflictException {
  public readonly safeErrorCode = 'ROOM_QR_ALREADY_EXISTS';

  public constructor() {
    super('An operational QR code already exists for this room.');
  }
}
