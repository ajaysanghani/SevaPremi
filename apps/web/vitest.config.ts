import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Next's tsconfig sets jsx:"preserve"; esbuild then emits classic
  // React.createElement calls. Force the automatic runtime so .tsx modules
  // (lib/markdown.tsx) and tests can render without importing React.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    alias: {
      // Resolve Next.js @/ path alias
      '@/': path.resolve(__dirname, './') + '/',
      // Stub server-only (Next.js RSC guard) — safe in vitest context
      'server-only': path.resolve(__dirname, './__mocks__/server-only.ts'),
    },
  },
});
