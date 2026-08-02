import { parseWorkerEnvironment, type WorkerEnvironment } from '@medar/config';
import type { DatabasePort } from '@medar/database';
import { Test, type TestingModule } from '@nestjs/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { DATABASE_PORT } from '../src/database.constants';
import { WorkerModule } from '../src/worker.module';

const environment: WorkerEnvironment = {
  DATABASE_URL: 'postgresql://foundation:foundation@127.0.0.1:5432/foundation',
  NODE_ENV: 'test',
};

interface LifecycleDatabaseDouble extends DatabasePort {
  readonly connected: boolean;
  readonly disconnected: boolean;
}

const createDatabaseDouble = (): LifecycleDatabaseDouble => {
  let connected = false;
  let disconnected = false;

  return {
    connect: () => {
      connected = true;
      return Promise.resolve();
    },
    disconnect: () => {
      disconnected = true;
      return Promise.resolve();
    },
    get connected() {
      return connected;
    },
    get disconnected() {
      return disconnected;
    },
    isReady: () => Promise.resolve(true),
  };
};

const openModules: TestingModule[] = [];

afterEach(async () => {
  await Promise.all(openModules.splice(0).map(async (moduleReference) => moduleReference.close()));
});

describe('Worker foundation', () => {
  it('bootstraps with an injectable database boundary and shuts down cleanly', async () => {
    const database = createDatabaseDouble();
    const moduleReference = await Test.createTestingModule({
      imports: [WorkerModule.register(environment)],
    })
      .overrideProvider(DATABASE_PORT)
      .useValue(database)
      .compile();
    openModules.push(moduleReference);

    await moduleReference.init();
    expect(database.connected).toBe(true);

    await moduleReference.close();
    openModules.splice(openModules.indexOf(moduleReference), 1);
    expect(database.disconnected).toBe(true);
  });

  it('fails fast when required Worker configuration is missing', () => {
    expect(() => parseWorkerEnvironment({ NODE_ENV: 'test' })).toThrow();
  });
});
