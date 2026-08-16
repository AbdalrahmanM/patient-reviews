import { Module } from '@nestjs/common';

import { AuthorizationModule } from '../authorization/authorization.module';
import { DatabaseModule } from '../database/database.module';

import { EvaluationController } from './evaluation.controller';
import { EvaluationService } from './evaluation.service';
import { HistoricalEvaluationController } from './historical-evaluation.controller';
import { PublicClientService } from './public-client.service';
import { ResponseController } from './response.controller';
import { ResponseService } from './response.service';

@Module({
  controllers: [ResponseController, EvaluationController, HistoricalEvaluationController],
  imports: [AuthorizationModule, DatabaseModule],
  exports: [PublicClientService, ResponseService],
  providers: [ResponseService, EvaluationService, PublicClientService],
})
export class ResponseModule {}
