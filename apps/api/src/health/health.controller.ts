import type { ApiSuccess } from '@medar/types';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';

import { HealthService, type HealthResult } from './health.service';

@Controller('health')
export class HealthController {
  public constructor(private readonly health: HealthService) {}

  @Get('live')
  public liveness(): ApiSuccess<HealthResult> {
    return { data: this.health.liveness() };
  }

  @Get('ready')
  public async readiness(): Promise<ApiSuccess<HealthResult>> {
    const result = await this.health.readiness();

    if (result.status !== 'ok') {
      throw new ServiceUnavailableException();
    }

    return { data: result };
  }
}
