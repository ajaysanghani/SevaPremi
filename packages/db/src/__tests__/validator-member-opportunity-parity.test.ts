import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SEEKING_KINDS,
  OPPORTUNITY_STATUSES,
  OPPORTUNITY_VISIBILITIES,
  memberOpportunitySaveInput,
} from '@sevapremi/validators';

// Parity between packages/validators/src/member-opportunity.ts and the
// member_opportunities DB contract (ADR 019). CLAUDE.md hard rule #2 is
// "typed end-to-end": the seeking_kind / status / visibility CHECK sets and
// the description bounds live in BOTH the migration and the Zod schemas, and
// nothing but this test pins them together. When one legitimately changes,
// update the other in the same PR (a widen also needs its own mini-ADR per
// the 017/018/019 precedent).

const REPO_ROOT = resolve(fileURLToPath(import.meta.url), '../../../../..');
const MIGRATION = resolve(
  REPO_ROOT,
  'supabase/migrations/20260707000002_p4_member_opportunities.sql',
);

const sql = readFileSync(MIGRATION, 'utf8');

// Matches the inner `<column> in ('a', 'b', …)` of a CHECK. The column
// definition line reads `<column> text not null … check (` so the first
// `<column>\s+in\s*(` in the file is the CHECK list itself.
function extractCheckSet(column: string): string[] {
  const m = sql.match(new RegExp(`${column}\\s+in\\s*\\(([^)]*)\\)`, 'i'));
  if (!m) throw new Error(`${column} CHECK not found in migration`);
  return [...m[1]!.matchAll(/'([a-z_]+)'/gi)].map((x) => x[1]!);
}

describe('validator ↔ migration parity — member_opportunities (ADR 019)', () => {
  it('seeking_kind CHECK matches SEEKING_KINDS exactly (order included)', () => {
    expect([...SEEKING_KINDS]).toEqual(extractCheckSet('seeking_kind'));
  });

  it('status CHECK matches OPPORTUNITY_STATUSES exactly (order included)', () => {
    expect([...OPPORTUNITY_STATUSES]).toEqual(extractCheckSet('status'));
  });

  it('visibility CHECK matches OPPORTUNITY_VISIBILITIES exactly (order included)', () => {
    expect([...OPPORTUNITY_VISIBILITIES]).toEqual(extractCheckSet('visibility'));
  });

  it('migration bounds description to 500 chars (the Zod max)', () => {
    expect(sql).toMatch(/char_length\(description\)\s*<=\s*500/);
  });

  const base = { seeking_kind: 'mentor', visibility: 'public' } as const;

  it('Zod accepts a 500-char description (migration upper bound)', () => {
    const res = memberOpportunitySaveInput.safeParse({ ...base, description: 'x'.repeat(500) });
    expect(res.success).toBe(true);
  });

  it('Zod rejects a 501-char description', () => {
    const res = memberOpportunitySaveInput.safeParse({ ...base, description: 'x'.repeat(501) });
    expect(res.success).toBe(false);
  });

  it('Zod rejects a whitespace-only description (migration btrim lower bound)', () => {
    const res = memberOpportunitySaveInput.safeParse({ ...base, description: '   ' });
    expect(res.success).toBe(false);
  });
});
