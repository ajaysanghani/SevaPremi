/**
 * Cross-cutting hygiene test for hard rule 12 in CLAUDE.md / AGENTS.md.
 *
 * Walks apps/web/app/** for `<HelpAnchor slug="X">` usages and asserts that
 * every X has a matching row in packages/db/src/seed/help-articles.ts.
 *
 * Lives in @sevapremi/validators because vitest is already wired here and
 * this test is workspace-scoped, not validator-specific.
 *
 * Run via: pnpm --filter @sevapremi/validators test
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..', '..', '..');
const appsWebRoot = join(repoRoot, 'apps', 'web', 'app');
const seedFile = join(repoRoot, 'packages', 'db', 'src', 'seed', 'help-articles.ts');

const HELP_ANCHOR_SLUG_RE = /<HelpAnchor\s+slug=["']([^"']+)["']/g;
const SEED_SLUG_RE = /^\s*slug:\s*'([^']+)'\s*,/gm;

function collectTsxFiles(dir: string, acc: string[] = []): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return acc;
  }
  for (const entry of entries) {
    if (entry === 'node_modules' || entry === '.next' || entry.startsWith('.')) continue;
    const full = join(dir, entry);
    let s;
    try {
      s = statSync(full);
    } catch {
      continue;
    }
    if (s.isDirectory()) {
      collectTsxFiles(full, acc);
    } else if (entry.endsWith('.tsx') || entry.endsWith('.ts')) {
      acc.push(full);
    }
  }
  return acc;
}

function extractUsedSlugs(): Map<string, string[]> {
  const usages = new Map<string, string[]>();
  const files = collectTsxFiles(appsWebRoot);
  for (const file of files) {
    const src = readFileSync(file, 'utf8');
    let m: RegExpExecArray | null;
    HELP_ANCHOR_SLUG_RE.lastIndex = 0;
    while ((m = HELP_ANCHOR_SLUG_RE.exec(src)) !== null) {
      const slug = m[1];
      if (!slug) continue;
      const prev = usages.get(slug) ?? [];
      prev.push(file);
      usages.set(slug, prev);
    }
  }
  return usages;
}

function extractSeededSlugs(): Set<string> {
  const src = readFileSync(seedFile, 'utf8');
  const slugs = new Set<string>();
  let m: RegExpExecArray | null;
  SEED_SLUG_RE.lastIndex = 0;
  while ((m = SEED_SLUG_RE.exec(src)) !== null) {
    if (m[1]) slugs.add(m[1]);
  }
  return slugs;
}

describe('HelpAnchor coverage (hard rule 12)', () => {
  it('every <HelpAnchor slug=X> has a matching row in help-articles seed', () => {
    const used = extractUsedSlugs();
    const seeded = extractSeededSlugs();

    const orphans: Array<{ slug: string; files: string[] }> = [];
    for (const [slug, files] of used) {
      if (!seeded.has(slug)) {
        orphans.push({ slug, files });
      }
    }

    expect(
      orphans,
      `HelpAnchor uses ${orphans.length} unknown slug(s):\n${orphans
        .map(
          (o) =>
            `  - "${o.slug}" in ${o.files.length} file(s):\n${o.files.map((f) => `      ${f}`).join('\n')}`,
        )
        .join('\n')}\n\nAdd the article to packages/db/src/seed/help-articles.ts or fix the slug.`,
    ).toEqual([]);
  });

  it('seed file parses and contains the canonical 15 P1/P1.5 slugs', () => {
    const seeded = extractSeededSlugs();
    const required = [
      'problem',
      'idea',
      'solution',
      'stakeholder',
      'locality',
      'verify',
      'editorial',
      'share',
      'save',
      'flag',
      'category',
      'tag',
      'like',
      'view-count',
      'moderation',
    ];
    const missing = required.filter((s) => !seeded.has(s));
    expect(missing, `Missing canonical seed slugs: ${missing.join(', ')}`).toEqual([]);
  });
});
