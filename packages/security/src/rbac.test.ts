import { describe, expect, it } from 'vitest';

import {
  assertSafeAuthorizationAuditMetadata,
  canonicalPermissionCatalog,
  canonicalRoleCodes,
  canonicalRolePermissions,
  isCanonicalPermissionCode,
} from './index';

describe('canonical RBAC policy catalog', () => {
  it('contains every approved canonical role and all 37 governed permissions', () => {
    expect(canonicalRoleCodes).toEqual([
      'SUPER_ADMIN',
      'GENERAL_MANAGER',
      'CHIEF_MEDICAL_OFFICER',
      'DEPARTMENT_MANAGER',
      'QUALITY_PATIENT_EXPERIENCE',
    ]);
    expect(canonicalPermissionCatalog).toHaveLength(37);
    expect(new Set(canonicalPermissionCatalog.map(([code]) => code)).size).toBe(37);
    expect(canonicalRolePermissions.SUPER_ADMIN).toContain('historical_response.read');
    expect(canonicalRolePermissions.DEPARTMENT_MANAGER).not.toContain('historical_response.read');
  });

  it('matches the approved doctor, survey, identity, settings, and phone restrictions', () => {
    expect(canonicalRolePermissions.SUPER_ADMIN).toContain('survey.publish');
    expect(canonicalRolePermissions.SUPER_ADMIN).toContain('permission.assign');
    expect(canonicalRolePermissions.SUPER_ADMIN).toContain('system_settings.manage');
    expect(canonicalRolePermissions.GENERAL_MANAGER).toContain('doctor_response.read');
    expect(canonicalRolePermissions.CHIEF_MEDICAL_OFFICER).toContain('doctor_response.read');
    expect(canonicalRolePermissions.DEPARTMENT_MANAGER).not.toContain('doctor_response.read');
    expect(canonicalRolePermissions.QUALITY_PATIENT_EXPERIENCE).not.toContain(
      'doctor_response.read',
    );
    for (const permissions of Object.values(canonicalRolePermissions)) {
      expect(permissions).not.toContain('phone.decrypt');
    }
  });

  it('keeps exports permission-specific and auditable by policy callers', () => {
    expect(canonicalRolePermissions.DEPARTMENT_MANAGER).toContain('response.export');
    expect(canonicalRolePermissions.QUALITY_PATIENT_EXPERIENCE).not.toContain('report.export');
    expect(isCanonicalPermissionCode('report.export')).toBe(true);
    expect(isCanonicalPermissionCode('export.everything')).toBe(false);
  });

  it('rejects non-allowlisted or sensitive audit metadata keys', () => {
    expect(() => {
      assertSafeAuthorizationAuditMetadata({ requiredPermission: 'department.read' });
    }).not.toThrow();
    expect(() => {
      assertSafeAuthorizationAuditMetadata({ affectedQrSourceCount: 2, state: 'RETIRED' });
    }).not.toThrow();
    expect(() => {
      assertSafeAuthorizationAuditMetadata({ token: 'prohibited' });
    }).toThrow('prohibited');
    expect(() => {
      assertSafeAuthorizationAuditMetadata({ arbitrary: 'value' });
    }).toThrow('non-allowlisted');
  });
});
