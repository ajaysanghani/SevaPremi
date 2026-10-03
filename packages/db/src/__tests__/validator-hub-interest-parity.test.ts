import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  HUB_ORG_TYPES,
  HUB_EXPECTED_MEMBERS,
  HUB_INTEREST_SOURCES,
  hubInterestSignalSchema,
} from '@sevapremi/validators';

// Parity between packages/validators/src/cocreation-hub.ts and the
// hub_interest_signals DB contract (ADR 021). CLAUDE.md hard rule #2 is
// "typed end-to-end": the org_type / expected_members / source CHECK sets and
// the why_text bound live in BOTH the migration and the Zod schema, and
// nothing but this test pins them together. When one legitimately changes,
// update the other in the same PR (a widen also needs its own mini-ADR per
// the 017–021 precedent).

const REPO_ROOT = resolve(fileURLToPath(import.meta.url), '../../../../..');
const MIGRATION = resolve(REPO_ROOT, 'supabase/migrations/20260712000010_hub_interest_signals.sql');

const sql = readFileSync(MIGRATION, 'utf8');

// Matches the inner `<column> in ('a', 'b', …)` of a CHECK — tolerant of the
// multi-line CHECK lists this migration uses.
function extractCheckSet(column: string): string[] {
  const m = sql.match(new RegExp(`${column}\\s+in\\s*\\(([^)]*)\\)`, 'i'));
  if (!m) throw new Error(`${column} CHECK not found in migration`);
  return [...m[1]!.matchAll(/'([a-z0-9_]+)'/gi)].map((x) => x[1]!);
}

describe('validator ↔ migration parity — hub_interest_signals (ADR 021)', () => {
  it('org_type CHECK matches HUB_ORG_TYPES exactly (order included)', () => {
    expect([...HUB_ORG_TYPES]).toEqual(extractCheckSet('org_type'));
  });

  it('expected_members CHECK matches HUB_EXPECTED_MEMBERS exactly (order included)', () => {
    expect([...HUB_EXPECTED_MEMBERS]).toEqual(extractCheckSet('expected_members'));
  });

  it('source CHECK matches HUB_INTEREST_SOURCES exactly (order included)', () => {
    expect([...HUB_INTEREST_SOURCES]).toEqual(extractCheckSet('source'));
  });

  it('migration bounds why_text to 500 chars (the Zod max)', () => {
    expect(sql).toMatch(/char_length\(why_text\)\s*<=\s*500/);
  });

  const base = {
    orgType: 'academic',
    orgName: 'Test College',
    contactName: 'Test Person',
    phone: '+91 98200 00000',
    localityText: 'Pune',
    contactConsentConfirmed: true,
  } as const;

  it('Zod accepts a minimal valid submission', () => {
    const res = hubInterestSignalSchema.safeParse(base);
    expect(res.success).toBe(true);
  });

  it('Zod accepts a 500-char why_text (migration upper bound)', () => {
    const res = hubInterestSignalSchema.safeParse({ ...base, whyText: 'x'.repeat(500) });
    expect(res.success).toBe(true);
  });

  it('Zod rejects a 501-char why_text (past the migration bound)', () => {
    const res = hubInterestSignalSchema.safeParse({ ...base, whyText: 'x'.repeat(501) });
    expect(res.success).toBe(false);
  });

  it('Zod rejects a missing consent (migration CHECK requires true)', () => {
    const res = hubInterestSignalSchema.safeParse({ ...base, contactConsentConfirmed: false });
    expect(res.success).toBe(false);
  });

  it('Zod rejects an org_type outside the CHECK set', () => {
    const res = hubInterestSignalSchema.safeParse({ ...base, orgType: 'cooperative' });
    expect(res.success).toBe(false);
  });

  it('Zod bounds org_name to 160 chars (migration upper bound)', () => {
    expect(hubInterestSignalSchema.safeParse({ ...base, orgName: 'x'.repeat(160) }).success).toBe(
      true,
    );
    expect(hubInterestSignalSchema.safeParse({ ...base, orgName: 'x'.repeat(161) }).success).toBe(
      false,
    );
    expect(sql).toMatch(/char_length\(org_name\)\s+between\s+1\s+and\s+160/);
  });

  it('migration bounds attribution columns (anon inserts bypass Zod via PostgREST)', () => {
    expect(sql).toMatch(/char_length\(referrer_url\)\s*<=\s*2048/);
    expect(sql).toMatch(/char_length\(utm_source\)\s*<=\s*120/);
    expect(sql).toMatch(/char_length\(utm_campaign\)\s*<=\s*120/);
  });

  it('migration caps circles_interested at 10 elements (the Zod max)', () => {
    expect(sql).toMatch(/array_length\(circles_interested,\s*1\),\s*0\)\s*<=\s*10/);
    expect(
      hubInterestSignalSchema.safeParse({
        ...base,
        circlesInterested: Array.from({ length: 10 }, (_, i) => `Circle ${i}`),
      }).success,
    ).toBe(true);
    expect(
      hubInterestSignalSchema.safeParse({
        ...base,
        circlesInterested: Array.from({ length: 11 }, (_, i) => `Circle ${i}`),
      }).success,
    ).toBe(false);
  });

  it('migration ships grants + the PII-safe view (hard rules 1 + 10)', () => {
    expect(sql).toMatch(/grant insert on public\.hub_interest_signals to anon, authenticated/);
    expect(sql).toMatch(/grant select on public\.hub_interest_signals to authenticated/);
    expect(sql).toMatch(/create or replace view public\.hub_interest_signals_safe/);
    expect(sql).toMatch(/security_invoker = true/);
    expect(sql).toMatch(/redact_phone\(phone\)/);
    expect(sql).toMatch(/redact_email\(email\)/);
    expect(sql).toMatch(/grant select on public\.hub_interest_signals_safe to authenticated/);
  });
});
