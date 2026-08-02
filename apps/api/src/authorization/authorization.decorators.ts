import type { CanonicalPermissionCode } from '@medar/security';
import type { AuthenticationStrength } from '@medar/types';
import { SetMetadata } from '@nestjs/common';

import {
  AUDIT_AUTHORIZATION_SUCCESS,
  MINIMUM_AUTHENTICATION_STRENGTH,
  REQUIRED_PERMISSION,
  REQUIRES_DOCTOR_DATA,
  REQUIRES_GLOBAL_SCOPE,
} from './authorization.constants';

export const RequirePermission = (
  permission: CanonicalPermissionCode,
): ClassDecorator & MethodDecorator => SetMetadata(REQUIRED_PERMISSION, permission);

export const RequireDoctorData = (): ClassDecorator & MethodDecorator =>
  SetMetadata(REQUIRES_DOCTOR_DATA, true);

export const RequireAuthenticationStrength = (
  strength: AuthenticationStrength,
): ClassDecorator & MethodDecorator => SetMetadata(MINIMUM_AUTHENTICATION_STRENGTH, strength);

export const RequireGlobalAuthorizationScope = (): ClassDecorator & MethodDecorator =>
  SetMetadata(REQUIRES_GLOBAL_SCOPE, true);

export const AuditAuthorizationSuccess = (): ClassDecorator & MethodDecorator =>
  SetMetadata(AUDIT_AUTHORIZATION_SUCCESS, true);
