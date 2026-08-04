import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';

import { AuthenticationStrengthPolicy } from './authentication-strength.policy';
import { AUTHORIZATION_CLOCK } from './authorization.constants';
import { AuthorizationGuard } from './authorization.guard';
import { AuthorizationService } from './authorization.service';
import { DoctorDataPolicy } from './doctor-data.policy';
import { PermissionPolicy } from './permission.policy';
import { ScopePolicy } from './scope.policy';

@Module({
  exports: [AuthorizationGuard, AuthorizationService],
  imports: [DatabaseModule],
  providers: [
    AuthorizationGuard,
    AuthorizationService,
    AuthenticationStrengthPolicy,
    DoctorDataPolicy,
    PermissionPolicy,
    ScopePolicy,
    {
      provide: AUTHORIZATION_CLOCK,
      useValue: { now: (): Date => new Date() },
    },
  ],
})
export class AuthorizationModule {}
