import 'reflect-metadata';

import path from 'node:path';

import { parseWorkerEnvironment } from '@medar/config';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { config as loadEnvironmentFile } from 'dotenv';

import { WorkerModule } from './worker.module';

const logger = new Logger('WorkerBootstrap');

const bootstrap = async (): Promise<void> => {
  loadEnvironmentFile({ path: path.resolve(__dirname, '../../../.env') });
  const environment = parseWorkerEnvironment(process.env);
  const application = await NestFactory.createApplicationContext(
    WorkerModule.register(environment),
  );
  application.enableShutdownHooks();
  logger.log(
    'Worker started; daily alert generation is available for explicit governed invocation.',
  );
};

void bootstrap();
