import {
  canonicalPermissionCatalog,
  canonicalRoleCodes,
  canonicalRolePermissions,
} from '@medar/security';

import { createPrismaClient } from './prisma-client';

const roleNames = {
  CHIEF_MEDICAL_OFFICER: 'Chief Medical Officer',
  DEPARTMENT_MANAGER: 'Department Manager',
  GENERAL_MANAGER: 'General Manager',
  QUALITY_PATIENT_EXPERIENCE: 'Quality / Patient Experience',
  SUPER_ADMIN: 'Super Admin',
} as const;

export interface CanonicalSeedResult {
  readonly permissionCount: number;
  readonly roleCount: number;
  readonly rolePermissionCount: number;
}

export const seedCanonicalAuthorization = async (
  databaseUrl: string,
): Promise<CanonicalSeedResult> => {
  const client = createPrismaClient(databaseUrl);
  try {
    return await client.$transaction(async (transaction) => {
      for (const [code, description, dataClass] of canonicalPermissionCatalog) {
        await transaction.permission.upsert({
          create: { code, dataClass, description, isSystem: true },
          update: { dataClass, description, isSystem: true, status: 'ACTIVE' },
          where: { code },
        });
      }

      for (const code of canonicalRoleCodes) {
        await transaction.role.upsert({
          create: { code, isSystem: true, name: roleNames[code] },
          update: { isSystem: true, name: roleNames[code], status: 'ACTIVE' },
          where: { code },
        });
      }

      const roles = await transaction.role.findMany({
        where: { code: { in: [...canonicalRoleCodes] } },
      });
      const permissions = await transaction.permission.findMany({
        where: { code: { in: canonicalPermissionCatalog.map(([code]) => code) } },
      });
      const roleIds = new Map(roles.map((role) => [role.code, role.id]));
      const permissionIds = new Map(
        permissions.map((permission) => [permission.code, permission.id]),
      );

      await transaction.rolePermission.deleteMany({
        where: { roleId: { in: roles.map((role) => role.id) } },
      });

      const mappings = canonicalRoleCodes.flatMap((roleCode) =>
        canonicalRolePermissions[roleCode].map((permissionCode) => {
          const roleId = roleIds.get(roleCode);
          const permissionId = permissionIds.get(permissionCode);
          if (roleId === undefined || permissionId === undefined) {
            throw new Error('Canonical authorization catalog resolution failed.');
          }
          return { permissionId, roleId };
        }),
      );
      await transaction.rolePermission.createMany({ data: mappings });

      return {
        permissionCount: permissions.length,
        roleCount: roles.length,
        rolePermissionCount: mappings.length,
      };
    });
  } finally {
    await client.$disconnect();
  }
};
