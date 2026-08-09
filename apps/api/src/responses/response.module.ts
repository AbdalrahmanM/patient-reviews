import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';

import { ResponseController } from './response.controller';
import { ResponseService } from './response.service';

@Module({
  controllers: [ResponseController],
  imports: [DatabaseModule],
  providers: [ResponseService],
})
export class ResponseModule {}
