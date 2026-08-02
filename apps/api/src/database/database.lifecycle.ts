import type { DatabasePort } from '@medar/database';
import { Inject, Injectable, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';

import { DATABASE_PORT } from './database.constants';

@Injectable()
export class DatabaseLifecycle implements OnModuleInit, OnApplicationShutdown {
  public constructor(@Inject(DATABASE_PORT) private readonly database: DatabasePort) {}

  public async onModuleInit(): Promise<void> {
    await this.database.connect();
  }

  public async onApplicationShutdown(): Promise<void> {
    await this.database.disconnect();
  }
}
