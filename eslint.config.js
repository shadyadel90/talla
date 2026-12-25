import js from '@eslint/js';
import globals from 'globals';

const used = {
  'no-unused-vars': ['error', { caughtErrors: 'none', ignoreRestSiblings: true }],
  'no-empty': ['error', { allowEmptyCatch: true }],
};

export default [
  { ignores: ['app/lib/', 'test-results/', 'playwright-report/'] },
  js.configs.recommended,
  { files: ['app/**'], languageOptions: { globals: { ...globals.browser, ort: 'readonly' } }, rules: used },
  { files: ['app/js/eye.js'], languageOptions: { sourceType: 'script', globals: globals.worker } },
  {
    files: ['*.js', 'tests/**'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: used,
  },
];
