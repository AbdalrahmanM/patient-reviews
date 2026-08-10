import { provisionFirstPilotStaff } from '../packages/database/src/pilot-staff-provisioning';

const value = (name: string): string => {
  const index = process.argv.indexOf(name);
  const result = index < 0 ? undefined : process.argv[index + 1];
  if (result === undefined || result.startsWith('--')) throw new Error(`${name} is required.`);
  return result;
};

const databaseUrl = process.env['DATABASE_URL'];
if (databaseUrl === undefined || databaseUrl.length === 0) {
  throw new Error(
    'DATABASE_URL is required and must be supplied through the operational environment.',
  );
}

const result = await provisionFirstPilotStaff({
  databaseUrl,
  entraObjectId: value('--entra-object-id'),
  entraTenantId: value('--entra-tenant-id'),
});
process.stdout.write(`${result}\n`);
