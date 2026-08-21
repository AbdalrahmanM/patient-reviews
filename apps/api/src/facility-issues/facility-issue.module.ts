import { Module } from '@nestjs/common';

import { AuthorizationModule } from '../authorization/authorization.module';
import { DatabaseModule } from '../database/database.module';

import {
  FacilityIssueController,
  PublicFacilityIssueController,
} from './facility-issue.controller';
import { FacilityIssueService } from './facility-issue.service';
@Module({
  controllers: [FacilityIssueController, PublicFacilityIssueController],
  imports: [AuthorizationModule, DatabaseModule],
  providers: [FacilityIssueService],
})
export class FacilityIssueModule {}
