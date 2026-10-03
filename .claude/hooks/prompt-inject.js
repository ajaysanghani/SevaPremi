#!/usr/bin/env node
// UserPromptSubmit hook — injects active phase context into every prompt.
// Keeps Claude oriented without the user having to repeat the session primer.

import { execSync } from 'child_process';
import { existsSync, readdirSync } from 'fs';

let branch = 'unknown';
try {
  branch = execSync('git branch --show-current', { stdio: 'pipe' }).toString().trim();
} catch {
  /* not a git repo or no commits */
}

// Derive phase from branch name (e.g. p1.7/onboarding → P1.7)
const phaseMatch = branch.match(/^p(\d+(?:\.\d+)?)/i);
const phase = phaseMatch ? `P${phaseMatch[1]}` : null;

// Find matching plan file
let planNote = '';
if (phase && existsSync('.claude/plans')) {
  const plans = readdirSync('.claude/plans');
  const slug = phase.toLowerCase().replace('.', '\\.');
  const match = plans.find((f) => new RegExp(`^${slug}[\\-_]`).test(f));
  if (match) planNote = ` Plan: .claude/plans/${match}.`;
}

const lines = [
  `[Session context — branch: ${branch}${phase ? `, phase: ${phase}` : ''}.${planNote}]`,
  '[Rules: pnpm only · deploy via git push · no live DB from laptop · no npm/yarn/force-push]',
  '[Architecture: apps/web (Next.js) · packages/db (Drizzle) · packages/ai (all LLM calls) · packages/ui · packages/i18n · packages/validators · packages/analytics]',
];

process.stdout.write(lines.join('\n') + '\n');
process.exit(0);
