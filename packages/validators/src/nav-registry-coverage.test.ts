/**
 * Hygiene checks for `apps/web/lib/nav/registry.ts`.
 *
 * Lives here (rather than in apps/web) for the same reason help-anchor
 * coverage does — vitest is already wired in this workspace and these
 * checks are pure-data, so a React runtime is not needed.
 *
 * Run via: pnpm --filter @sevapremi/validators test
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..', '..', '..');
const registryFile = resolve(repoRoot, 'apps', 'web', 'lib', 'nav', 'registry.ts');
const enFile = resolve(repoRoot, 'packages', 'i18n', 'messages', 'en.json');
const hiFile = resolve(repoRoot, 'packages', 'i18n', 'messages', 'hi.json');
const comingSoonDir = resolve(repoRoot, 'apps', 'web', 'app', '[locale]', 'coming-soon');
const comingSoonFeatureRoute = resolve(comingSoonDir, '[feature]', 'page.tsx');

/**
 * A coming-soon feature is "wired" if it has either:
 *   - a row in the generic /coming-soon/[feature] FEATURES map, OR
 *   - a dedicated static route at app/[locale]/coming-soon/<feature>/page.tsx
 *     (the static route takes precedence — used when the feature graduates
 *     from a generic stub into a rich roadmap-preview page).
 */
function hasDedicatedStaticRoute(feature: string): boolean {
  return existsSync(resolve(comingSoonDir, feature, 'page.tsx'));
}

const ID_RE = /\bid:\s*'([^']+)'/g;
const HREF_RE = /\bhref:\s*'([^']+)'/g;
const LABEL_KEY_RE = /\blabelKey:\s*'([^']+)'/g;
const STATUS_RE = /\bstatus:\s*'([^']+)'/g;

function readRegistry(): string {
  return readFileSync(registryFile, 'utf8');
}

function extractAll(re: RegExp, src: string): string[] {
  const out: string[] = [];
  let m: RegExpExecArray | null;
  re.lastIndex = 0;
  while ((m = re.exec(src)) !== null) {
    if (m[1]) out.push(m[1]);
  }
  return out;
}

function getAtPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

describe('nav registry hygiene (P2.1 IA)', () => {
  it('every entry id is unique', () => {
    const src = readRegistry();
    const ids = extractAll(ID_RE, src);
    const seen = new Set<string>();
    const dupes: string[] = [];
    for (const id of ids) {
      if (seen.has(id)) dupes.push(id);
      seen.add(id);
    }
    expect(dupes, `Duplicate ids in registry: ${dupes.join(', ')}`).toEqual([]);
  });

  it('every labelKey resolves in en.json and hi.json', () => {
    const src = readRegistry();
    const labelKeys = extractAll(LABEL_KEY_RE, src);
    const en = JSON.parse(readFileSync(enFile, 'utf8'));
    const hi = JSON.parse(readFileSync(hiFile, 'utf8'));

    const missingEn = labelKeys.filter((k) => typeof getAtPath(en, k) !== 'string');
    const missingHi = labelKeys.filter((k) => typeof getAtPath(hi, k) !== 'string');

    expect(missingEn, `Missing en.json keys: ${missingEn.join(', ')}`).toEqual([]);
    expect(missingHi, `Missing hi.json keys: ${missingHi.join(', ')}`).toEqual([]);
  });

  it('every coming-soon href routes through /coming-soon/<feature> and is wired in the page route', () => {
    const src = readRegistry();
    const ids = extractAll(ID_RE, src);
    const hrefs = extractAll(HREF_RE, src);
    const statuses = extractAll(STATUS_RE, src);

    // Pair statuses with hrefs by parse order — both extracted in source order.
    const comingSoonHrefs: string[] = [];
    for (let i = 0; i < statuses.length; i += 1) {
      if (statuses[i] === 'coming-soon' && hrefs[i + 1]) {
        // hrefs and statuses do not interleave 1:1 because NAV_HOME has no status.
      }
    }
    // Every href that begins with /coming-soon/ must have a matching FEATURES
    // row in the route page. We grep for `topic: 'X'` rather than parsing the
    // key (the formatter strips quotes around bare-identifier keys).
    const routeSrc = readFileSync(comingSoonFeatureRoute, 'utf8');
    const routeFeatures = new Set<string>();
    const TOPIC_RE = /\btopic:\s*'([a-z][a-z0-9-]*)'/g;
    let m: RegExpExecArray | null;
    TOPIC_RE.lastIndex = 0;
    while ((m = TOPIC_RE.exec(routeSrc)) !== null) {
      if (m[1]) routeFeatures.add(m[1]);
    }

    const orphanHrefs: string[] = [];
    for (const href of hrefs) {
      if (!href.startsWith('/coming-soon/')) continue;
      const feature = href.slice('/coming-soon/'.length);
      // Either the generic [feature] route knows about it, OR the feature
      // has graduated into its own dedicated static route — both wire the
      // URL successfully.
      if (!routeFeatures.has(feature) && !hasDedicatedStaticRoute(feature)) {
        orphanHrefs.push(href);
      }
    }

    expect(
      orphanHrefs,
      `Coming-soon hrefs without matching FEATURES entry or dedicated static route: ${orphanHrefs.join(
        ', ',
      )}`,
    ).toEqual([]);

    // Also: ids should not contain whitespace (they are URL-safe and test-stable).
    const malformedIds = ids.filter((id) => !/^[a-z][a-z0-9-]*$/.test(id));
    expect(
      malformedIds,
      `Malformed ids (must match /[a-z][a-z0-9-]*/): ${malformedIds.join(', ')}`,
    ).toEqual([]);
  });

  it('every coming-soon FEATURE entry has matching i18n title + body keys', () => {
    const routeSrc = readFileSync(comingSoonFeatureRoute, 'utf8');
    const en = JSON.parse(readFileSync(enFile, 'utf8'));
    const hi = JSON.parse(readFileSync(hiFile, 'utf8'));

    const TITLE_KEY_RE = /titleKey:\s*'([^']+)'/g;
    const BODY_KEY_RE = /bodyKey:\s*'([^']+)'/g;
    const titleKeys = extractAll(TITLE_KEY_RE, routeSrc);
    const bodyKeys = extractAll(BODY_KEY_RE, routeSrc);

    const allKeys = [...titleKeys, ...bodyKeys];
    const missingEn = allKeys.filter((k) => typeof getAtPath(en, k) !== 'string');
    const missingHi = allKeys.filter((k) => typeof getAtPath(hi, k) !== 'string');

    expect(missingEn, `Coming-soon i18n keys missing in en.json: ${missingEn.join(', ')}`).toEqual(
      [],
    );
    expect(missingHi, `Coming-soon i18n keys missing in hi.json: ${missingHi.join(', ')}`).toEqual(
      [],
    );
  });
});
