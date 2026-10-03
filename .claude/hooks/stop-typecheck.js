#!/usr/bin/env node
// Stop hook — runs typecheck when Claude finishes a turn.
// If types fail, prints a warning so the next prompt starts aware of the debt.
// Does NOT block Claude from stopping (exits 0 always).

import { execSync } from 'child_process';

try {
  execSync('pnpm typecheck 2>&1', { stdio: 'pipe', cwd: process.cwd() });
  // Typecheck passed — silent
} catch (err) {
  const output = err.stdout?.toString() || err.stderr?.toString() || '';
  const errorLines = output.split('\n').filter((l) => l.includes('error TS'));
  const count = errorLines.length;
  process.stdout.write(
    `\n⚠️  [Stop hook] ${count} TypeScript error(s) remain — fix before opening PR.\n` +
      errorLines.slice(0, 5).join('\n') +
      (count > 5 ? `\n  … and ${count - 5} more. Run: pnpm typecheck` : '') +
      '\n',
  );
}

process.exit(0);
