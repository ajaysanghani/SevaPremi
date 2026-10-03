import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOLUTION_BLUEPRINT_STATUSES, canTransitionStatus } from '@sevapremi/validators';

// Parity between the Zod state graph in packages/validators/src/solution-blueprint.ts
// (SOLUTION_BLUEPRINT_STATUSES + canTransitionStatus) and the LIVE v2 database
// contract for solution blueprints.
//
// CLAUDE.md hard rule #2 is "typed end-to-end". The v2 state machine is split across
// two DB objects, both defined in the C4 content migration:
//
//   • solution_details.workflow_state CHECK — the allowed status *set*
//     ['draft','in_review','active','rejected','archived']
//   • guard_solution_workflow_state() trigger — the one forbidden move
//     (draft→active without verifier/editorial). Unlike the legacy P1 trigger this
//     is NOT an exhaustive whitelist; it asserts a single rule.
//
// The table was later renamed solution_details → solution_blueprint_details
// (20260622000001), but the CHECK and the guard are *defined* here and carried by
// RENAME, so this migration remains the source of truth for both.
//
// Earlier this test validated against the legacy P1 trigger
// (20260512000010_solution_details.sql, enforce_solution_status_transition), which
// uses a different status set ('verified'/'retired') and is not part of the v2 DB.
// That drift is what this rewrite corrects.
//
// When the v2 status set or the guard rule legitimately changes, update both the
// migration AND solution-blueprint.ts in the same PR.

const REPO_ROOT = resolve(fileURLToPath(import.meta.url), '../../../../..');
const V2_MIGRATION = resolve(REPO_ROOT, 'supabase/migrations/20260523000005_v2_c4_content.sql');

const sql = readFileSync(V2_MIGRATION, 'utf8');

// Scope to the solution_details table block. Another table (inspiration_details) in
// the same file also has a workflow_state CHECK with a different set, so we slice
// from the table create down to the guard function before extracting the CHECK.
function solutionTableBlock(src: string): string {
  const start = src.indexOf('create table if not exists public.solution_details');
  if (start < 0) throw new Error('solution_details table create not found in v2 migration');
  const end = src.indexOf('public.guard_solution_workflow_state', start);
  return src.slice(start, end < 0 ? undefined : end);
}

function extractWorkflowStateSet(block: string): string[] {
  const m = block.match(/check\s*\(\s*workflow_state\s+in\s*\(([^)]*)\)/i);
  if (!m) throw new Error('workflow_state CHECK not found on solution_details');
  return [...m[1]!.matchAll(/'([a-z_]+)'/gi)].map((x) => x[1]!);
}

// The guard body declares the single forbidden transition as:
//   if old.workflow_state = 'X' and new.workflow_state = 'Y' ... then raise ...
function extractGuardTransitions(src: string): Array<[string, string]> {
  const pattern =
    /old\.workflow_state\s*=\s*'([a-z_]+)'\s+and\s+new\.workflow_state\s*=\s*'([a-z_]+)'/gi;
  return [...src.matchAll(pattern)].map((m) => [m[1]!, m[2]!] as [string, string]);
}

describe('validator ↔ v2 DB parity — solution_blueprint workflow_state', () => {
  const block = solutionTableBlock(sql);
  const dbStates = extractWorkflowStateSet(block);
  const guardTransitions = extractGuardTransitions(sql);

  it('migration declares the workflow_state CHECK set (sanity)', () => {
    expect(dbStates.length).toBeGreaterThan(0);
  });

  it('the guard declares its forbidden transition(s) (sanity)', () => {
    expect(guardTransitions.length).toBeGreaterThan(0);
  });

  it('validator status set matches the workflow_state CHECK exactly (order included)', () => {
    expect([...SOLUTION_BLUEPRINT_STATUSES]).toEqual(dbStates);
  });

  it('the guard only blocks the draft→active shortcut (not a whitelist)', () => {
    // The v2 guard enforces exactly one rule. If a future edit turns it into a
    // multi-rule whitelist, this test should be revisited deliberately.
    expect(guardTransitions).toEqual([['draft', 'active']]);
  });

  it('the validator never lists a transition the guard forbids', () => {
    const forbidden: string[] = [];
    for (const [from, to] of guardTransitions) {
      if (canTransitionStatus(from as never, to as never)) {
        forbidden.push(`${from}->${to} (guard forbids; validator allows)`);
      }
    }
    expect(forbidden).toEqual([]);
  });

  it('every status the guard references is a known validator status', () => {
    const known = new Set<string>(SOLUTION_BLUEPRINT_STATUSES);
    const unknown: string[] = [];
    for (const [from, to] of guardTransitions) {
      if (!known.has(from)) unknown.push(from);
      if (!known.has(to)) unknown.push(to);
    }
    expect(unknown).toEqual([]);
  });

  it('every validator transition stays within the DB-allowed status set', () => {
    const allowed = new Set<string>(dbStates);
    const offenders: string[] = [];
    for (const from of SOLUTION_BLUEPRINT_STATUSES) {
      for (const to of SOLUTION_BLUEPRINT_STATUSES) {
        if (!canTransitionStatus(from as never, to as never)) continue;
        if (!allowed.has(from) || !allowed.has(to)) {
          offenders.push(`${from}->${to}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
