import type { WorkerEnvironment } from '@medar/config';
import { DatabaseClient } from '@medar/database';
import { Module, type DynamicModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { DailyAlertService } from './daily-alert.service';
import { CASE_REPOSITORY, DATABASE_PORT } from './database.constants';
import { DatabaseLifecycle } from './database.lifecycle';

@Module({})
export class WorkerModule {
  public static register(environment: WorkerEnvironment): DynamicModule {
    return {
      imports: [
        ConfigModule.forRoot({
          cache: true,
          ignoreEnvFile: true,
          isGlobal: true,
          load: [() => environment],
        }),
      ],
      module: WorkerModule,
      providers: [
        {
          inject: [ConfigService],
          provide: DATABASE_PORT,
          useFactory: (config: ConfigService): DatabaseClient =>
            new DatabaseClient(config.getOrThrow<string>('DATABASE_URL')),
        },
        { provide: CASE_REPOSITORY, useExisting: DATABASE_PORT },
        DatabaseLifecycle,
        DailyAlertService,
      ],
    };
  }
}
