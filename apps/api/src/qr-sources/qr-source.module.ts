import { Module } from '@nestjs/common';

import { AuthorizationModule } from '../authorization/authorization.module';
import { DatabaseModule } from '../database/database.module';
import { ResponseModule } from '../responses/response.module';

import {
  PublicServicePointController,
  PublicSurveySourceController,
  QrSourceAdminController,
} from './qr-source.controller';
import { QrSourceService } from './qr-source.service';

@Module({
  controllers: [
    QrSourceAdminController,
    PublicSurveySourceController,
    PublicServicePointController,
  ],
  imports: [AuthorizationModule, DatabaseModule, ResponseModule],
  providers: [QrSourceService],
})
export class QrSourceModule {}
