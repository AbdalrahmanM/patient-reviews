import { Module } from '@nestjs/common';

import { AuthorizationModule } from '../authorization/authorization.module';
import { DatabaseModule } from '../database/database.module';

import { CaseController } from './case.controller';
import { CaseService } from './case.service';
@Module({
  controllers: [CaseController],
  imports: [AuthorizationModule, DatabaseModule],
  providers: [CaseService],
})
export class CaseModule {}
