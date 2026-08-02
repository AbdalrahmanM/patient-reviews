import type { Server } from 'node:http';

import type {
  AuthorizationAuditInput,
  AuthorizationRepository,
  AuthorizationResourceScope,
  AuthorizationSnapshot,
  VerifiedRequestPrincipal,
} from '@medar/types';
import { Controller, Get, type INestApplication, UseGuards } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { NextFunction, Response } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AUTHORIZATION_REPOSITORY } from '../database/database.constants';
import { correlationIdMiddleware } from '../http/correlation-id.middleware';
import type { AuthorizedRequest } from '../http/request-context';
import { SafeExceptionFilter } from '../http/safe-exception.filter';

import { AuthenticationStrengthPolicy } from './authentication-strength.policy';
import { AUTHORIZATION_CLOCK } from './authorization.constants';
import {
  RequireAuthenticationStrength,
  RequireDoctorData,
  RequireGlobalAuthorizationScope,
  RequirePermission,
} from './authorization.decorators';
import { AuthorizationGuard } from './authorization.guard';
import { AuthorizationService } from './authorization.service';
import { DoctorDataPolicy } from './doctor-data.policy';
import { PermissionPolicy } from './permission.policy';
import { ScopePolicy } from './scope.policy';

const now = new Date('2026-08-02T12:00:00.000Z');
const userId = '71000000-0000-4000-8000-000000000001';
const departmentId = '72000000-0000-4000-8000-000000000001';
const principal: VerifiedRequestPrincipal = {
  authenticationStrength: 'STANDARD',
  internalUserId: userId,
  kind: 'VERIFIED_INTERNAL',
};

const activeSnapshot = (): AuthorizationSnapshot => ({
  assignments: [
    {
      directPermissionCodes: [],
      effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
      id: '73000000-0000-4000-8000-000000000001',
      roleCode: 'CHIEF_MEDICAL_OFFICER',
      rolePermissionCodes: ['department.read', 'doctor_response.read'],
      scopes: [{ type: 'GLOBAL' }, { referenceId: departmentId, type: 'DEPARTMENT' }],
      status: 'ACTIVE',
    },
  ],
  doctorEligibility: [{ effectiveFrom: new Date('2026-08-01T00:00:00.000Z'), status: 'ACTIVE' }],
  explicitDenies: [],
  internalUserId: userId,
  userStatus: 'ACTIVE',
});

class GuardRepositoryDouble implements AuthorizationRepository {
  public readonly audits: AuthorizationAuditInput[] = [];
  public snapshot: AuthorizationSnapshot | undefined = activeSnapshot();

  public appendAuditEvent(input: AuthorizationAuditInput): Promise<void> {
    this.audits.push(input);
    return Promise.resolve();
  }

  public findAuthorizationSnapshot(): Promise<AuthorizationSnapshot | undefined> {
    return Promise.resolve(this.snapshot);
  }
}

@Controller('guard-test')
@UseGuards(AuthorizationGuard)
class GuardTestController {
  @Get('global')
  @RequirePermission('department.read')
  @RequireGlobalAuthorizationScope()
  public global(): Readonly<{ allowed: true }> {
    return { allowed: true };
  }

  @Get('scoped')
  @RequirePermission('department.read')
  public scoped(): Readonly<{ allowed: true }> {
    return { allowed: true };
  }

  @Get('doctor')
  @RequirePermission('doctor_response.read')
  @RequireDoctorData()
  public doctor(): Readonly<{ allowed: true }> {
    return { allowed: true };
  }

  @Get('step-up')
  @RequirePermission('department.read')
  @RequireGlobalAuthorizationScope()
  @RequireAuthenticationStrength('STEP_UP_VERIFIED')
  public stepUp(): Readonly<{ allowed: true }> {
    return { allowed: true };
  }

  @Get('missing-metadata')
  public missingMetadata(): Readonly<{ allowed: true }> {
    return { allowed: true };
  }
}

describe('NestJS authorization guard boundary', () => {
  const repository = new GuardRepositoryDouble();
  let application: INestApplication;
  let httpServer: Server;
  let currentPrincipal: VerifiedRequestPrincipal | undefined;
  let currentScope: AuthorizationResourceScope = { departmentId };

  beforeAll(async () => {
    const moduleReference = await Test.createTestingModule({
      controllers: [GuardTestController],
      providers: [
        AuthorizationGuard,
        AuthorizationService,
        AuthenticationStrengthPolicy,
        DoctorDataPolicy,
        PermissionPolicy,
        Reflector,
        ScopePolicy,
        { provide: AUTHORIZATION_CLOCK, useValue: { now: (): Date => now } },
        { provide: AUTHORIZATION_REPOSITORY, useValue: repository },
      ],
    }).compile();
    application = moduleReference.createNestApplication();
    application.use(
      correlationIdMiddleware,
      (requestValue: AuthorizedRequest, _response: Response, next: NextFunction): void => {
        if (currentPrincipal === undefined) {
          requestValue.principal = undefined;
        } else {
          requestValue.principal = currentPrincipal;
        }
        requestValue.authorizationResourceScope = currentScope;
        next();
      },
    );
    application.useGlobalFilters(new SafeExceptionFilter());
    await application.init();
    httpServer = application.getHttpServer() as Server;
  });

  beforeEach(() => {
    repository.snapshot = activeSnapshot();
    repository.audits.splice(0);
    currentPrincipal = principal;
    currentScope = { departmentId };
  });

  afterAll(async () => {
    await application.close();
  });

  it('denies a missing principal with a safe authentication error', async () => {
    currentPrincipal = undefined;
    const response = await request(httpServer).get('/guard-test/global').expect(401);
    expect(response.body).toMatchObject({ error: { code: 'AUTHENTICATION_REQUIRED' } });
  });

  it('does not trust an arbitrary identity header', async () => {
    currentPrincipal = undefined;
    await request(httpServer)
      .get('/guard-test/global')
      .set('x-internal-user-id', userId)
      .expect(401);
  });

  it('denies an inactive principal at the backend boundary', async () => {
    repository.snapshot = { ...activeSnapshot(), userStatus: 'DISABLED' };
    const response = await request(httpServer).get('/guard-test/global').expect(403);
    expect(response.body).toMatchObject({ error: { code: 'FORBIDDEN' } });
  });

  it('uses permission and scope metadata to allow a scoped request', async () => {
    await request(httpServer).get('/guard-test/scoped').expect(200, {
      allowed: true,
    });
  });

  it('applies explicit deny metadata-independent policy evaluation', async () => {
    repository.snapshot = {
      ...activeSnapshot(),
      explicitDenies: [
        {
          effectiveFrom: new Date('2026-08-01T00:00:00.000Z'),
          permissionCode: 'department.read',
          scope: { referenceId: departmentId, type: 'DEPARTMENT' },
        },
      ],
    };
    await request(httpServer).get('/guard-test/scoped').expect(403);
  });

  it('applies the doctor-data policy metadata', async () => {
    repository.snapshot = { ...activeSnapshot(), doctorEligibility: [] };
    await request(httpServer).get('/guard-test/doctor').expect(403);
  });

  it('maps step-up denial without exposing assignment details', async () => {
    const response = await request(httpServer).get('/guard-test/step-up').expect(403);
    expect(response.body).toMatchObject({
      error: { code: 'STEP_UP_AUTHENTICATION_REQUIRED' },
    });
    expect(JSON.stringify(response.body)).not.toContain('CHIEF_MEDICAL_OFFICER');
  });

  it('allows a verified step-up principal', async () => {
    currentPrincipal = { ...principal, authenticationStrength: 'STEP_UP_VERIFIED' };
    await request(httpServer).get('/guard-test/step-up').expect(200);
  });

  it('defaults a guarded operation with no permission metadata to deny', async () => {
    await request(httpServer).get('/guard-test/missing-metadata').expect(403);
    expect(repository.audits.at(-1)?.reasonCode).toBe('DENY_PERMISSION');
  });
});
