import { DatabaseClient } from '@medar/database';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  ADMINISTRATION_REPOSITORY,
  AUTHENTICATION_REPOSITORY,
  AUTHORIZATION_REPOSITORY,
  DATABASE_PORT,
} from './database.constants';
import { DatabaseLifecycle } from './database.lifecycle';

@Module({
  exports: [
    ADMINISTRATION_REPOSITORY,
    AUTHENTICATION_REPOSITORY,
    AUTHORIZATION_REPOSITORY,
    DATABASE_PORT,
  ],
  providers: [
    {
      inject: [ConfigService],
      provide: DatabaseClient,
      useFactory: (config: ConfigService): DatabaseClient =>
        new DatabaseClient(config.getOrThrow<string>('DATABASE_URL')),
    },
    {
      provide: DATABASE_PORT,
      useExisting: DatabaseClient,
    },
    {
      provide: ADMINISTRATION_REPOSITORY,
      useExisting: DatabaseClient,
    },
    {
      provide: AUTHORIZATION_REPOSITORY,
      useExisting: DatabaseClient,
    },
    {
      provide: AUTHENTICATION_REPOSITORY,
      useExisting: DatabaseClient,
    },
    DatabaseLifecycle,
  ],
})
export class DatabaseModule {}
