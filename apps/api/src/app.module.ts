import type { ApiEnvironment } from '@medar/config';
import { Module, type DynamicModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AuthenticationModule } from './authentication/authentication.module';
import { AuthorizationModule } from './authorization/authorization.module';
import { CaseModule } from './cases/case.module';
import { FacilityIssueModule } from './facility-issues/facility-issue.module';
import { HealthModule } from './health/health.module';
import { QrSourceModule } from './qr-sources/qr-source.module';
import { ResponseModule } from './responses/response.module';
import { SurveyModule } from './surveys/survey.module';
import { UsersModule } from './users/users.module';

@Module({})
export class AppModule {
  public static register(environment: ApiEnvironment): DynamicModule {
    return {
      imports: [
        ConfigModule.forRoot({
          cache: true,
          ignoreEnvFile: true,
          isGlobal: true,
          load: [() => environment],
        }),
        HealthModule,
        AuthenticationModule,
        AuthorizationModule,
        QrSourceModule,
        ResponseModule,
        SurveyModule,
        UsersModule,
        CaseModule,
        FacilityIssueModule,
      ],
      module: AppModule,
    };
  }
}
