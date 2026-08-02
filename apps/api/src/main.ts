import 'reflect-metadata';

import path from 'node:path';

import { parseApiEnvironment } from '@medar/config';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { config as loadEnvironmentFile } from 'dotenv';

import { AppModule } from './app.module';
import { configureApiApplication } from './bootstrap';

const logger = new Logger('ApiBootstrap');

const bootstrap = async (): Promise<void> => {
  loadEnvironmentFile({ path: path.resolve(__dirname, '../../../.env') });
  const environment = parseApiEnvironment(process.env);
  const application = await NestFactory.create<NestExpressApplication>(
    AppModule.register(environment),
    { bodyParser: false },
  );
  configureApiApplication(application, environment);
  await application.listen(environment.API_PORT, environment.API_HOST);
  logger.log(`API listening on configured port ${String(environment.API_PORT)}`);
};

void bootstrap();
