import { DatabaseClient } from '@medar/database';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  ADMINISTRATION_REPOSITORY,
  AUTHENTICATION_REPOSITORY,
  AUTHORIZATION_REPOSITORY,
  DATABASE_PORT,
  QR_SOURCE_REPOSITORY,
  RESPONSE_REPOSITORY,
  CASE_REPOSITORY,
  SURVEY_REPOSITORY,
  FACILITY_ISSUE_REPOSITORY,
} from './database.constants';
import { DatabaseLifecycle } from './database.lifecycle';

@Module({
  exports: [
    ADMINISTRATION_REPOSITORY,
    AUTHENTICATION_REPOSITORY,
    AUTHORIZATION_REPOSITORY,
    DATABASE_PORT,
    QR_SOURCE_REPOSITORY,
    RESPONSE_REPOSITORY,
    CASE_REPOSITORY,
    SURVEY_REPOSITORY,
    FACILITY_ISSUE_REPOSITORY,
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
    {
      provide: SURVEY_REPOSITORY,
      useExisting: DatabaseClient,
    },
    {
      provide: QR_SOURCE_REPOSITORY,
      useExisting: DatabaseClient,
    },
    {
      provide: RESPONSE_REPOSITORY,
      useExisting: DatabaseClient,
    },
    {
      provide: CASE_REPOSITORY,
      useExisting: DatabaseClient,
    },
    { provide: FACILITY_ISSUE_REPOSITORY, useExisting: DatabaseClient },
    DatabaseLifecycle,
  ],
})
export class DatabaseModule {}
