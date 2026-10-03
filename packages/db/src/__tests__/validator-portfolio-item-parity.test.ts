import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PORTFOLIO_KINDS,
  PORTFOLIO_VISIBILITIES,
  MAX_PORTFOLIO_ITEMS,
  portfolioItemSaveInput,
} from '@sevapremi/validators';

// Parity between packages/validators/src/portfolio-item.ts and the
// portfolio_items DB contract (ADR 020). CLAUDE.md hard rule #2 is "typed
// end-to-end": the kind / visibility CHECK sets, the title/description/url
// bounds and the 20-item cap live in BOTH the migration and the Zod schemas,
// and nothing but this test pins them together. When one legitimately
// changes, update the other in the same PR (a widen also needs its own
// mini-ADR per the 017/018/019/020 precedent).

const REPO_ROOT = resolve(fileURLToPath(import.meta.url), '../../../../..');
const MIGRATION = resolve(REPO_ROOT, 'supabase/migrations/20260710000001_p4_portfolio_items.sql');

const sql = readFileSync(MIGRATION, 'utf8');

// Matches the inner `<column> in ('a', 'b', …)` of a CHECK. The column
// definition line reads `<column> text not null … check (` so the first
// `<column>\s+in\s*(` in the file is the CHECK list itself.
function extractCheckSet(column: string): string[] {
  const m = sql.match(new RegExp(`${column}\\s+in\\s*\\(([^)]*)\\)`, 'i'));
  if (!m) throw new Error(`${column} CHECK not found in migration`);
  return [...m[1]!.matchAll(/'([a-z_]+)'/gi)].map((x) => x[1]!);
}

describe('validator ↔ migration parity — portfolio_items (ADR 020)', () => {
  it('kind CHECK matches PORTFOLIO_KINDS exactly (order included)', () => {
    expect([...PORTFOLIO_KINDS]).toEqual(extractCheckSet('kind'));
  });

  it('visibility CHECK matches PORTFOLIO_VISIBILITIES exactly (order included)', () => {
    expect([...PORTFOLIO_VISIBILITIES]).toEqual(extractCheckSet('visibility'));
  });

  it('migration bounds title to 120 chars (the Zod max)', () => {
    expect(sql).toMatch(/char_length\(title\)\s*<=\s*120/);
  });

  it('migration bounds description to 500 chars (the Zod max)', () => {
    expect(sql).toMatch(/char_length\(description\)\s*<=\s*500/);
  });

  it('migration pins url to http(s) (the Zod protocol regex)', () => {
    expect(sql).toMatch(/url\s*~\s*'\^https\?:\/\/'/);
  });

  it(`migration caps a profile at MAX_PORTFOLIO_ITEMS (${MAX_PORTFOLIO_ITEMS})`, () => {
    expect(sql).toMatch(new RegExp(`>=\\s*${MAX_PORTFOLIO_ITEMS}\\b`));
    expect(sql).toMatch(/enforce_portfolio_items_cap/);
  });

  const base = {
    kind: 'project',
    title: 'Ward water budget tracker',
    visibility: 'public',
  } as const;

  it('Zod accepts a 120-char title (migration upper bound)', () => {
    const res = portfolioItemSaveInput.safeParse({ ...base, title: 'x'.repeat(120) });
    expect(res.success).toBe(true);
  });

  it('Zod rejects a 121-char title', () => {
    const res = portfolioItemSaveInput.safeParse({ ...base, title: 'x'.repeat(121) });
    expect(res.success).toBe(false);
  });

  it('Zod rejects a whitespace-only title (migration btrim lower bound)', () => {
    const res = portfolioItemSaveInput.safeParse({ ...base, title: '   ' });
    expect(res.success).toBe(false);
  });

  it('Zod accepts a 500-char description (migration upper bound)', () => {
    const res = portfolioItemSaveInput.safeParse({ ...base, description: 'x'.repeat(500) });
    expect(res.success).toBe(true);
  });

  it('Zod rejects a 501-char description', () => {
    const res = portfolioItemSaveInput.safeParse({ ...base, description: 'x'.repeat(501) });
    expect(res.success).toBe(false);
  });

  it('Zod rejects a non-http(s) url (migration protocol CHECK)', () => {
    const res = portfolioItemSaveInput.safeParse({ ...base, url: 'ftp://example.org/work' });
    expect(res.success).toBe(false);
  });

  it('Zod accepts an https url', () => {
    const res = portfolioItemSaveInput.safeParse({ ...base, url: 'https://example.org/work' });
    expect(res.success).toBe(true);
  });

  it('Zod rejects an impossible calendar date', () => {
    const res = portfolioItemSaveInput.safeParse({ ...base, happened_on: '2026-02-31' });
    expect(res.success).toBe(false);
  });

  it('Zod accepts a real date', () => {
    const res = portfolioItemSaveInput.safeParse({ ...base, happened_on: '2026-03-01' });
    expect(res.success).toBe(true);
  });

  it('Zod rejects unknown keys (.strict() — PII cannot sneak in)', () => {
    const res = portfolioItemSaveInput.safeParse({ ...base, phone: '9820020753' });
    expect(res.success).toBe(false);
  });
});
