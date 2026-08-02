import type { ApiEnvironment } from '@medar/config';
import type { DatabasePort } from '@medar/database';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { IsString, MinLength } from 'class-validator';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module';
import { configureApiApplication, createApiValidationPipe } from '../src/bootstrap';
import { DATABASE_PORT } from '../src/database/database.constants';

class ProbeBody {
  @IsString()
  @MinLength(2)
  public name = '';
}

const environment: ApiEnvironment = {
  API_BODY_LIMIT_BYTES: 16_384,
  API_CORS_ORIGINS: ['http://localhost:3000'],
  API_HOST: '127.0.0.1',
  API_PORT: 3001,
  DATABASE_URL: 'postgresql://foundation:foundation@127.0.0.1:5432/foundation',
  NODE_ENV: 'test',
};

interface DatabaseDouble extends DatabasePort {
  readonly connects: number;
  readonly disconnects: number;
}

const createDatabaseDouble = (ready = true): DatabaseDouble => {
  let connects = 0;
  let disconnects = 0;

  return {
    connect: () => {
      connects += 1;
      return Promise.resolve();
    },
    disconnect: () => {
      disconnects += 1;
      return Promise.resolve();
    },
    get connects() {
      return connects;
    },
    get disconnects() {
      return disconnects;
    },
    isReady: () => Promise.resolve(ready),
  };
};

const openApplications: NestExpressApplication[] = [];

const createApplication = async (database: DatabasePort): Promise<NestExpressApplication> => {
  const moduleReference = await Test.createTestingModule({
    imports: [AppModule.register(environment)],
  })
    .overrideProvider(DATABASE_PORT)
    .useValue(database)
    .compile();
  const application = moduleReference.createNestApplication<NestExpressApplication>();
  configureApiApplication(application, environment);
  await application.init();
  openApplications.push(application);
  return application;
};

afterEach(async () => {
  await Promise.all(openApplications.splice(0).map(async (application) => application.close()));
});

describe('API foundation', () => {
  it('returns a safe liveness response and a correlation ID', async () => {
    const application = await createApplication(createDatabaseDouble());
    const response = await request(application.getHttpServer())
      .get('/api/v1/health/live')
      .set('x-request-id', 'foundation-request-123')
      .expect(200);

    expect(response.headers['x-request-id']).toBe('foundation-request-123');
    expect(response.body).toEqual({ data: { status: 'ok' } });
  });

  it('reports readiness through the isolated database dependency', async () => {
    const application = await createApplication(createDatabaseDouble(true));

    await request(application.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(200, { data: { status: 'ok' } });
  });

  it('returns a safe unavailable response without database details', async () => {
    const application = await createApplication(createDatabaseDouble(false));
    const response = await request(application.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(503);

    const body: unknown = response.body;
    expect(body).toMatchObject({ error: { code: 'SERVICE_UNAVAILABLE' } });
    expect(JSON.stringify(body)).not.toContain('postgresql://');
  });

  it('rejects non-whitelisted body fields through the configured global pipe', async () => {
    const validationPipe = createApiValidationPipe();

    await expect(
      validationPipe.transform(
        { name: 'valid', secret: 'must-not-be-reflected' },
        { data: '', metatype: ProbeBody, type: 'body' },
      ),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('returns a safe error envelope for unknown routes', async () => {
    const application = await createApplication(createDatabaseDouble());
    const response = await request(application.getHttpServer())
      .get('/api/v1/not-present')
      .expect(404);

    const body: unknown = response.body;
    expect(body).toMatchObject({ error: { code: 'NOT_FOUND' } });
    expect(body).not.toHaveProperty('error.stack');
  });
});
