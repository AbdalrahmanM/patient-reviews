import js from '@eslint/js';
import importPlugin from 'eslint-plugin-import-x';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypeScript from 'eslint-config-next/typescript';
import tseslint from 'typescript-eslint';

const sourceFiles = ['*.config.ts', 'apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}', 'test/**/*.ts'];
const serverFiles = [
  'apps/api/**/*.ts',
  'apps/worker/**/*.ts',
  'packages/config/**/*.ts',
  'packages/database/**/*.ts',
  'packages/security/**/*.ts',
];

export default tseslint.config(
  {
    ignores: [
      '**/.next/**',
      '**/coverage/**',
      '**/dist/**',
      '**/node_modules/**',
      'packages/database/src/generated/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked.map((configuration) => ({
    ...configuration,
    files: sourceFiles,
  })),
  ...tseslint.configs.stylisticTypeChecked.map((configuration) => ({
    ...configuration,
    files: sourceFiles,
  })),
  {
    files: sourceFiles,
    plugins: {
      'import-x': importPlugin,
    },
    languageOptions: {
      parserOptions: {
        project: [
          './apps/*/tsconfig*.json',
          './packages/*/tsconfig*.json',
          './tsconfig.eslint.json',
        ],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { fixStyle: 'inline-type-imports', prefer: 'type-imports' },
      ],
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        { allowExpressions: true, allowHigherOrderFunctions: true },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      'import-x/no-cycle': ['error', { ignoreExternal: true }],
      'import-x/order': [
        'error',
        {
          alphabetize: { caseInsensitive: true, order: 'asc' },
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          'newlines-between': 'always',
        },
      ],
      'no-console': 'error',
      'no-empty': ['error', { allowEmptyCatch: false }],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['apps/*', '*/apps/*', '**/apps/*'],
              message: 'Applications must not import another application.',
            },
          ],
        },
      ],
    },
  },
  {
    files: serverFiles,
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'error',
      '@typescript-eslint/no-extraneous-class': 'off',
    },
  },
  ...nextVitals.map((configuration) => ({
    ...configuration,
    files: ['apps/web/**/*.{ts,tsx}'],
    rules: {
      ...configuration.rules,
      '@next/next/no-html-link-for-pages': 'off',
    },
  })),
  ...nextTypeScript.map((configuration) => ({
    ...configuration,
    files: ['apps/web/**/*.{ts,tsx}'],
  })),
  {
    ...tseslint.configs.disableTypeChecked,
    files: ['**/*.{js,mjs,cjs}'],
  },
);
