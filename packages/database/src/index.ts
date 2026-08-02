import { parseDatabaseEnvironment } from '@medar/config';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from './generated/prisma/client';

export interface DatabasePort {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isReady(): Promise<boolean>;
}

export const evaluateDatabaseReadiness = async (
  readinessQuery: () => Promise<unknown>,
): Promise<boolean> => {
  try {
    await readinessQuery();
    return true;
  } catch (_error: unknown) {
    return false;
  }
};

export class DatabaseClient implements DatabasePort {
  readonly #client: PrismaClient;

  public constructor(databaseUrl: string) {
    const environment = parseDatabaseEnvironment({ DATABASE_URL: databaseUrl });
    const adapter = new PrismaPg({ connectionString: environment.DATABASE_URL });
    this.#client = new PrismaClient({ adapter });
  }

  public async connect(): Promise<void> {
    await this.#client.$connect();
  }

  public async disconnect(): Promise<void> {
    await this.#client.$disconnect();
  }

  public async isReady(): Promise<boolean> {
    return evaluateDatabaseReadiness(async () => this.#client.$queryRaw`SELECT 1`);
  }
}
