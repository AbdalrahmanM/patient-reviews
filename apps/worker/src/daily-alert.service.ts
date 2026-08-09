import type { CaseRepository } from '@medar/types';
import { Inject, Injectable } from '@nestjs/common';

import { CASE_REPOSITORY } from './database.constants';

@Injectable()
export class DailyAlertService {
  public constructor(@Inject(CASE_REPOSITORY) private readonly cases: CaseRepository) {}
  public async generate(
    reportingDate: string,
    now = new Date(),
  ): Promise<{ readonly batchesCreated: number; readonly casesIncluded: number }> {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(reportingDate)) throw new Error('INVALID_REPORTING_DATE');
    return this.cases.createDailyAlertBatches(reportingDate, now);
  }
}
