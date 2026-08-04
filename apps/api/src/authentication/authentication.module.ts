import type { ApiEnvironment } from '@medar/config';
import { MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';

import { readApiEnvironment } from '../config/api-environment';
import { DatabaseModule } from '../database/database.module';

import { AuthenticationController } from './authentication.controller';
import { AuthenticationService } from './authentication.service';
import { AUTHENTICATION_CLOCK, OIDC_CLIENT } from './authentication.types';
import { CsrfGuard } from './csrf.guard';
import { MsalOidcClient } from './oidc.client';
import { SessionMiddleware } from './session.middleware';

@Module({
  controllers: [AuthenticationController],
  exports: [AuthenticationService],
  imports: [DatabaseModule],
  providers: [
    AuthenticationService,
    SessionMiddleware,
    {
      inject: [ConfigService],
      provide: OIDC_CLIENT,
      useFactory: (config: ConfigService<ApiEnvironment, true>): MsalOidcClient =>
        new MsalOidcClient(readApiEnvironment(config)),
    },
    {
      provide: AUTHENTICATION_CLOCK,
      useValue: { now: (): Date => new Date() },
    },
    {
      provide: APP_GUARD,
      useClass: CsrfGuard,
    },
  ],
})
export class AuthenticationModule implements NestModule {
  public configure(consumer: MiddlewareConsumer): void {
    consumer.apply(SessionMiddleware).forRoutes('*');
  }
}
