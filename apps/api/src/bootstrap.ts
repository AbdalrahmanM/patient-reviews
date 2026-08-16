import type { ApiEnvironment } from '@medar/config';
import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import express from 'express';
import helmet from 'helmet';

import { correlationIdMiddleware } from './http/correlation-id.middleware';
import { SafeExceptionFilter } from './http/safe-exception.filter';

export const configureApiApplication = (
  application: NestExpressApplication,
  environment: ApiEnvironment,
): void => {
  application.setGlobalPrefix('api/v1');
  if (environment.AUTH_TRUST_PROXY) {
    application.set('trust proxy', 1);
  }
  application.enableShutdownHooks();
  application.use(helmet());
  application.enableCors({
    credentials: true,
    allowedHeaders: [
      'content-type',
      'idempotency-key',
      'x-correlation-id',
      'x-csrf-token',
      'x-request-id',
    ],
    methods: ['DELETE', 'GET', 'HEAD', 'OPTIONS', 'PATCH', 'POST', 'PUT'],
    exposedHeaders: ['retry-after'],
    origin: environment.API_CORS_ORIGINS,
  });
  application.use(
    correlationIdMiddleware,
    express.json({ limit: environment.API_BODY_LIMIT_BYTES }),
    express.urlencoded({ extended: false, limit: environment.API_BODY_LIMIT_BYTES }),
  );
  application.useGlobalPipes(createApiValidationPipe());
  application.useGlobalFilters(new SafeExceptionFilter());
};

export const createApiValidationPipe = (): ValidationPipe =>
  new ValidationPipe({
    forbidNonWhitelisted: true,
    transform: true,
    whitelist: true,
  });
