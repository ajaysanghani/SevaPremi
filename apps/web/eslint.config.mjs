import { FlatCompat } from '@eslint/eslintrc';

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

const eslintConfig = [
  {
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts', '.vercel/**'],
  },
  ...compat.extends('next/core-web-vitals'),
  {
    rules: {
      'react/no-unescaped-entities': 'off',
    },
  },
  {
    files: ['components/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}'],
    ignores: ['lib/auth/redirect.ts', 'lib/auth/redirect.test.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "MemberExpression[object.object.name='window'][object.property.name='location'][property.name='origin']",
          message:
            'Use buildAuthCallbackUrl() from @/lib/auth/redirect instead of window.location.origin for OAuth redirects. See P2.8 plan for context (.claude/plans/p2.8-homepage-and-shared-shell.md).',
        },
      ],
    },
  },
];

export default eslintConfig;
