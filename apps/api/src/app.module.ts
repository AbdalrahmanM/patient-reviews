import type { ApiEnvironment } from '@medar/config';
import { Module, type DynamicModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { HealthModule } from './health/health.module';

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
      ],
      module: AppModule,
    };
  }
}
