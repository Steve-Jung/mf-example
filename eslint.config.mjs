import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import reactHooksPlugin from 'eslint-plugin-react-hooks';

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.output/**',
      '**/.turbo/**',
      '**/.next/**',
      '**/.mf/**',
      '**/@mf-types/**',
      // 앱 생성 틀이라 __PASCAL__ 같은 자리표시자가 들어 있어야 한다
      'scripts/templates/**',
    ],
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      '@typescript-eslint': tsPlugin,
      'react-hooks': reactHooksPlugin,
    },
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      quotes: ['error', 'single', { avoidEscape: true }],
      // early return 아래에 훅이 들어가면 렌더마다 훅 개수가 달라져 화면 전체가 죽는다
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          // 오버레이를 여는 이동은 렌더 시점 location으로 조립하면 연타 시 같은 URL이 두 번
          // push된다 — 그만큼 뒤로가기를 더 눌러야 닫힌다(2026-08-03).
          selector:
            "CallExpression[callee.name='setSearchParams'] CallExpression[callee.name='setStackParam']",
          message:
            '오버레이 열기는 useOverlayNavigate(@mf-project/ui)를 거쳐야 한다 — setSearchParams 직접 호출은 연타 시 히스토리가 중복 push된다.',
        },
      ],
    },
  },
  {
    files: ['apps/demo1/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@chakra-ui/*'],
              message: 'Chakra UI has been removed. Use Tailwind CSS classes instead.',
            },
            {
              group: ['@emotion/*'],
              message: '@emotion has been removed. Use Tailwind CSS or inline styles instead.',
            },
          ],
        },
      ],
    },
  },
];
