import type { GovernedContextType } from '@medar/types';

import { provisionPilotContext } from '../packages/database/src/pilot-context-provisioning';

const value = (name: string, required = true): string | undefined => {
  const index = process.argv.indexOf(name);
  const result = index < 0 ? undefined : process.argv[index + 1];
  if (required && (result === undefined || result.startsWith('--')))
    throw new Error(`${name} is required.`);
  return result;
};
const databaseUrl = process.env['DATABASE_URL'];
if (databaseUrl === undefined || databaseUrl.length === 0)
  throw new Error('DATABASE_URL is required.');
const rawType = value('--type');
if (
  ![
    'HOSPITAL',
    'BUILDING',
    'DEPARTMENT',
    'CLINIC',
    'FLOOR',
    'ROOM',
    'SERVICE_POINT',
    'UNIT',
    'LOCATION',
  ].includes(rawType ?? '')
)
  throw new Error('--type is invalid.');
const result = await provisionPilotContext({
  databaseUrl,
  ...(value('--department-reference', false) === undefined
    ? {}
    : { departmentReference: value('--department-reference', false) }),
  machineCode: value('--machine-code') ?? '',
  nameAr: value('--name-ar') ?? '',
  nameEn: value('--name-en') ?? '',
  nameTr: value('--name-tr') ?? '',
  ...(value('--parent-reference', false) === undefined
    ? {}
    : { parentReference: value('--parent-reference', false) }),
  type: rawType as GovernedContextType,
});
process.stdout.write(
  `${result.created ? 'PROVISIONED' : 'ALREADY_PROVISIONED'} ${result.reference}\n`,
);
