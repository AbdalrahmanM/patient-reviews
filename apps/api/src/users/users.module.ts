import { Module } from '@nestjs/common';

import { AuthorizationModule } from '../authorization/authorization.module';
import { DatabaseModule } from '../database/database.module';

import { AuthorizationAdministrationService } from './authorization-administration.service';
import { SessionAdministrationService } from './session-administration.service';

@Module({
  exports: [AuthorizationAdministrationService, SessionAdministrationService],
  imports: [AuthorizationModule, DatabaseModule],
  providers: [AuthorizationAdministrationService, SessionAdministrationService],
})
export class UsersModule {}
