import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/.next/**', '**/generated/**', '**/node_modules/**', 'reference/**', 'docs/**'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  { files: ['**/test/**', '**/*.test.ts', '**/e2e/**'], rules: { '@typescript-eslint/no-non-null-assertion': 'off' } },
);
