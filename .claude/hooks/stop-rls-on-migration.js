#!/usr/bin/env node
// Stop hook — when migrations were touched on this branch, run the RLS
// coverage check. Surfaces tables that ship without an RLS policy before
// CI does (one missed policy = founder-killing data leak).
// Does NOT block Claude from stopping (exits 0 always).

import { execSync } from 'child_process';
import { existsSync } from 'fs';

function safeExec(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf8', stdio: 'pipe' });
  } catch {
    return '';
  }
}

const branchDiff = safeExec('git diff --name-only origin/main...HEAD');
const workingTree = safeExec('git diff --name-only');
const staged = safeExec('git diff --name-only --cached');

const touched = (branchDiff + '\n' + workingTree + '\n' + staged).split('\n').filter(Boolean);

const migrationsTouched = touched.some((p) => p.startsWith('supabase/migrations/'));

if (!migrationsTouched) {
  process.exit(0);
}

const script = '.github/scripts/check-rls-coverage.sh';
if (!existsSync(script)) {
  process.stdout.write(
    `\n⚠️  [Stop hook] migrations changed but ${script} not found — skipping RLS check.\n`,
  );
  process.exit(0);
}

process.stdout.write('\n🔒 [Stop hook] migrations touched — running RLS coverage check…\n');

try {
  const out = execSync(`bash ${script}`, { encoding: 'utf8', stdio: 'pipe' });
  if (out.trim()) {
    process.stdout.write(out);
  } else {
    process.stdout.write('✅ RLS coverage check clean.\n');
  }
} catch (err) {
  process.stdout.write('\n⚠️  RLS COVERAGE CHECK FAILED — review before pushing:\n');
  process.stdout.write(err.stdout?.toString() ?? err.stderr?.toString() ?? err.message ?? '');
  process.stdout.write('\n');
}

process.exit(0);
