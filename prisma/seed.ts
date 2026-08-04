import { seedCanonicalAuthorization } from '../packages/database/src/canonical-seed';

const databaseUrl = process.env['DATABASE_URL'];
if (databaseUrl === undefined || databaseUrl.length === 0) {
  throw new Error('DATABASE_URL is required for canonical authorization seeding.');
}
const result = await seedCanonicalAuthorization(databaseUrl);

process.stdout.write(
  `Seeded ${String(result.roleCount)} roles, ${String(result.permissionCount)} permissions, and ${String(result.rolePermissionCount)} role-permission mappings.\n`,
);
