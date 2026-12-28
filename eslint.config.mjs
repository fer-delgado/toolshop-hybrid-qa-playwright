import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';

export default tseslint.config(
  {
    ignores: [
      'node_modules/',
      'playwright-report/',
      'blob-report/',
      'test-results/',
      'playwright/.auth/',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Reconoce helpers de aserción tipo expectLoggedIn() en Page Objects
      'playwright/expect-expect': [
        'warn',
        { assertFunctionPatterns: ['^expect.*'] },
      ],
      // Permite anotaciones informativas y adjuntos sin considerar condicionales como anti-patrón
      'playwright/no-conditional-in-test': 'off',
    },
  },
  {
    // Las Custom Fixtures de Playwright usan ({}, use) cuando no dependen de otra fixture
    files: ['src/fixtures/**/*.ts'],
    rules: {
      'no-empty-pattern': 'off',
    },
  }
);
