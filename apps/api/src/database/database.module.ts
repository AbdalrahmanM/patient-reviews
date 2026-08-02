import { DatabaseClient, type DatabasePort } from '@medar/database';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { DATABASE_PORT } from './database.constants';
import { DatabaseLifecycle } from './database.lifecycle';

@Module({
  exports: [DATABASE_PORT],
  providers: [
    {
      inject: [ConfigService],
      provide: DATABASE_PORT,
      useFactory: (config: ConfigService): DatabasePort =>
        new DatabaseClient(config.getOrThrow<string>('DATABASE_URL')),
    },
    DatabaseLifecycle,
  ],
})
export class DatabaseModule {}
