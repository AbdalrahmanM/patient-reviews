import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';

import { AuthorizationAdministrationService } from './authorization-administration.service';

@Module({
  exports: [AuthorizationAdministrationService],
  imports: [DatabaseModule],
  providers: [AuthorizationAdministrationService],
})
export class UsersModule {}
