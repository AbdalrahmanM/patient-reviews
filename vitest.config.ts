import path from 'node:path';

import { defineConfig } from 'vitest/config';

const workspaceRoot = import.meta.dirname;

export default defineConfig({
  oxc: {
    decorator: {
      emitDecoratorMetadata: true,
      legacy: true,
    },
    jsx: {
      runtime: 'automatic',
    },
  },
  resolve: {
    alias: {
      '@medar/config': path.resolve(workspaceRoot, 'packages/config/src/index.ts'),
      '@medar/database': path.resolve(workspaceRoot, 'packages/database/src/index.ts'),
      '@medar/localization': path.resolve(workspaceRoot, 'packages/localization/src/index.ts'),
      '@medar/security': path.resolve(workspaceRoot, 'packages/security/src/index.ts'),
      '@medar/types': path.resolve(workspaceRoot, 'packages/types/src/index.ts'),
      '@medar/ui': path.resolve(workspaceRoot, 'packages/ui/src/index.tsx'),
    },
  },
  test: {
    coverage: {
      exclude: [
        '**/*.config.*',
        '**/*.d.ts',
        '**/dist/**',
        '**/generated/**',
        '**/node_modules/**',
      ],
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
    },
    environment: 'node',
    exclude: ['**/*.integration.test.{ts,tsx}', '**/node_modules/**'],
    include: ['apps/**/*.test.{ts,tsx}', 'packages/**/*.test.{ts,tsx}'],
    setupFiles: ['./test/setup.ts'],
  },
});
