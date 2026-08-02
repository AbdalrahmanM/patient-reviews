import type { DatabasePort } from '@medar/database';
import type { ServiceHealthStatus } from '@medar/types';
import { Inject, Injectable } from '@nestjs/common';

import { DATABASE_PORT } from '../database/database.constants';

export interface HealthResult {
  readonly status: ServiceHealthStatus;
}

@Injectable()
export class HealthService {
  public constructor(@Inject(DATABASE_PORT) private readonly database: DatabasePort) {}

  public liveness(): HealthResult {
    return { status: 'ok' };
  }

  public async readiness(): Promise<HealthResult> {
    return { status: (await this.database.isReady()) ? 'ok' : 'unavailable' };
  }
}
