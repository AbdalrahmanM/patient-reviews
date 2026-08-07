import { Module } from '@nestjs/common';

import { AuthorizationModule } from '../authorization/authorization.module';
import { DatabaseModule } from '../database/database.module';

import { SurveyController } from './survey.controller';
import { SurveyService } from './survey.service';

@Module({
  controllers: [SurveyController],
  imports: [AuthorizationModule, DatabaseModule],
  providers: [SurveyService],
})
export class SurveyModule {}
