import { Module } from '@nestjs/common';

import { AuthorizationModule } from '../authorization/authorization.module';
import { DatabaseModule } from '../database/database.module';

import { PublicSurveySourceController, QrSourceAdminController } from './qr-source.controller';
import { QrSourceService } from './qr-source.service';

@Module({
  controllers: [QrSourceAdminController, PublicSurveySourceController],
  imports: [AuthorizationModule, DatabaseModule],
  providers: [QrSourceService],
})
export class QrSourceModule {}
