import { Module } from '@nestjs/common';

import { AuthorizationModule } from '../authorization/authorization.module';
import { DatabaseModule } from '../database/database.module';

import { AdministrationController } from './administration.controller';
import { AdministrationService } from './administration.service';
import { AuthorizationAdministrationService } from './authorization-administration.service';
import { SessionAdministrationService } from './session-administration.service';

@Module({
  controllers: [AdministrationController],
  exports: [
    AdministrationService,
    AuthorizationAdministrationService,
    SessionAdministrationService,
  ],
  imports: [AuthorizationModule, DatabaseModule],
  providers: [
    AdministrationService,
    AuthorizationAdministrationService,
    SessionAdministrationService,
  ],
})
export class UsersModule {}
