import { ConflictException } from '@nestjs/common';

export type SafeAdministrationConflictCode =
  | 'ADMINISTRATION_DUPLICATE'
  | 'ADMINISTRATION_INVALID_STATE'
  | 'ADMINISTRATION_LAST_SUPER_ADMIN'
  | 'ADMINISTRATION_STALE_WRITE';

export class AdministrationConflictException extends ConflictException {
  public constructor(public readonly safeErrorCode: SafeAdministrationConflictCode) {
    super('The administrative mutation conflicts with current state.');
  }
}
