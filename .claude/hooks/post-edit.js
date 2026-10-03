#!/usr/bin/env node
// PostToolUse(Write|Edit) hook — runs prettier on the just-edited file.
//
// Worktree-safe: walks up from cwd to find node_modules/.bin/prettier so
// it works in both the main repo and in git worktrees (which don't carry
// their own node_modules). Failures land in .claude/hook-failures.log
// instead of being silently swallowed — past prettier-not-found drops
// shipped six unformatted markdown files to CI before being noticed.

import { execFileSync } from 'child_process';
import { existsSync, appendFileSync, mkdirSync } from 'fs';
import { join, dirname, resolve } from 'path';

const FORMATTABLE = /\.(ts|tsx|js|jsx|json|md|yml|yaml|css)$/;
const SKIP_PATH_FRAGMENTS = ['node_modules', '.next', '.vercel', 'dist', '.turbo'];

// Locate prettier's JS entry directly — NOT the .bin/.cmd shim. On Windows,
// child_process can't spawn .cmd shims without shell:true (EINVAL since
// Node 20). Invoking the .cjs entry with process.execPath sidesteps that.
function findPrettierEntry(startDir) {
  let d = resolve(startDir);
  while (true) {
    const candidate = join(d, 'node_modules', 'prettier', 'bin', 'prettier.cjs');
    if (existsSync(candidate)) return candidate;
    const parent = dirname(d);
    if (parent === d) return null;
    d = parent;
  }
}

function logFailure(message) {
  try {
    const logDir = join(process.cwd(), '.claude');
    if (!existsSync(logDir)) mkdirSync(logDir, { recursive: true });
    appendFileSync(
      join(logDir, 'hook-failures.log'),
      `${new Date().toISOString()} post-edit: ${message}\n`,
    );
  } catch {
    // best-effort; never block Claude on a logging error
  }
}

let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  raw += chunk;
});
process.stdin.on('end', () => {
  let filePath = '';
  try {
    const payload = JSON.parse(raw);
    filePath = payload?.tool_input?.file_path || payload?.file_path || '';
  } catch {
    process.exit(0);
  }

  if (!filePath) process.exit(0);
  if (!FORMATTABLE.test(filePath)) process.exit(0);
  if (SKIP_PATH_FRAGMENTS.some((f) => filePath.includes(f))) process.exit(0);

  const prettierEntry = findPrettierEntry(process.cwd()) || findPrettierEntry(dirname(filePath));
  if (!prettierEntry) {
    logFailure(`prettier package not found (cwd=${process.cwd()}, file=${filePath})`);
    process.exit(0);
  }

  try {
    execFileSync(process.execPath, [prettierEntry, '--write', filePath, '--log-level', 'warn'], {
      stdio: 'pipe',
      cwd: process.cwd(),
    });
  } catch (e) {
    const stderr = e.stderr ? e.stderr.toString().trim() : '';
    const stdout = e.stdout ? e.stdout.toString().trim() : '';
    logFailure(
      `prettier failed on ${filePath}: ${e.message}` +
        (stderr ? ` | stderr: ${stderr}` : '') +
        (stdout ? ` | stdout: ${stdout}` : ''),
    );
  }

  process.exit(0);
});
