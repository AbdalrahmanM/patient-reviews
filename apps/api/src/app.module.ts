import type { ApiEnvironment } from '@medar/config';
import { Module, type DynamicModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AuthorizationModule } from './authorization/authorization.module';
import { HealthModule } from './health/health.module';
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
        AuthorizationModule,
        UsersModule,
      ],
      module: AppModule,
    };
  }
}
