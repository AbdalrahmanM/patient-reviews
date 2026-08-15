import { Module } from '@nestjs/common';

import { AuthorizationModule } from '../authorization/authorization.module';
import { DatabaseModule } from '../database/database.module';

import { EvaluationController } from './evaluation.controller';
import { EvaluationService } from './evaluation.service';
import { HistoricalEvaluationController } from './historical-evaluation.controller';
import { ResponseController } from './response.controller';
import { ResponseService } from './response.service';

@Module({
  controllers: [ResponseController, EvaluationController, HistoricalEvaluationController],
  imports: [AuthorizationModule, DatabaseModule],
  providers: [ResponseService, EvaluationService],
})
export class ResponseModule {}
