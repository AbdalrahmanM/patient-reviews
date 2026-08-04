import { parseDatabaseEnvironment } from '@medar/config';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from './generated/prisma/client';

export const createPrismaClient = (databaseUrl: string): PrismaClient => {
  const environment = parseDatabaseEnvironment({ DATABASE_URL: databaseUrl });
  const adapter = new PrismaPg({ connectionString: environment.DATABASE_URL });
  return new PrismaClient({ adapter });
};
