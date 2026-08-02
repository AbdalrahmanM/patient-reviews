import path from 'node:path';

import { defineConfig } from 'vitest/config';

const workspaceRoot = import.meta.dirname;

export default defineConfig({
  oxc: {
    decorator: {
      emitDecoratorMetadata: true,
      legacy: true,
    },
  },
  resolve: {
    alias: {
      '@medar/config': path.resolve(workspaceRoot, 'packages/config/src/index.ts'),
      '@medar/database': path.resolve(workspaceRoot, 'packages/database/src/index.ts'),
      '@medar/security': path.resolve(workspaceRoot, 'packages/security/src/index.ts'),
      '@medar/types': path.resolve(workspaceRoot, 'packages/types/src/index.ts'),
    },
  },
  test: {
    environment: 'node',
    fileParallelism: false,
    include: ['apps/**/*.integration.test.ts', 'packages/**/*.integration.test.ts'],
    maxWorkers: 1,
    setupFiles: ['./test/setup.ts'],
    testTimeout: 30_000,
  },
});
