/**
 * Seed loader — India SWM ecosystem CSV → public.stakeholders
 *
 * Plan: .claude/plans/p2.9-stakeholders-cleanliness-seed.md
 * CSV : packages/db/src/seed/raw/stakeholders-cleanliness.csv (139 data rows)
 *
 * Idempotent: ON CONFLICT (name, jurisdiction_scope, jurisdiction_value) DO NOTHING.
 * Re-running on the same CSV produces zero new inserts (URL-flake retries
 * may insert previously-skipped rows; that is intentional eventual
 * consistency, not a duplicate).
 *
 * Required env:
 *   DATABASE_URL        — postgres:// connection string for Test or Live.
 *                         Direct postgres connections bypass RLS, which is
 *                         what every other seed in this repo uses. The Test
 *                         and Live URLs are both already in GitHub Actions
 *                         (SUPABASE_TEST_DB_URL / SUPABASE_LIVE_DB_URL).
 *   LIVE_SEED_CONFIRM   — required when DATABASE_URL points at Live;
 *                         must equal `YES_<today YYYY-MM-DD>`.
 *
 * Run (Test, laptop):
 *   pnpm db:seed:stakeholders-cleanliness
 *
 * Run (Live, GitHub Actions only):
 *   gh workflow run db-deploy.yml \
 *     -f env=live -f run_seeds=true \
 *     -f seed=stakeholders-cleanliness \
 *     -f confirm=YES_$(date +%Y-%m-%d)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

import postgres from 'postgres';
import { parse as parseCsv } from 'csv-parse/sync';

import { stakeholderRowSchema, type StakeholderRow } from '@sevapremi/validators';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SEED_NAME = 'stakeholders-cleanliness';
const SOURCE_TAG = 'cleanliness-csv-v1';
const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

const TEST_REF = 'gjwjltwyiowqmaiothqo';
const LIVE_REF = 'twdjiobfandbrvhshkwb';

const URL_TIMEOUT_MS = 5000;
const URL_REDIRECT_MAX = 3;
const URL_CONCURRENCY = 8;

// CSV cities we hardcode a city_slug for when the locality lookup misses.
const KNOWN_CITY_SLUGS: Record<string, string> = {
  Pune: 'pune',
  Bengaluru: 'bengaluru',
  Mumbai: 'mumbai',
  Delhi: 'delhi',
  Bhopal: 'bhopal',
};

// Indian state name → ISO-ish two-letter code. Limited to states that appear
// in the cleanliness CSV's `jurisdiction_value` column.
const STATE_CODES: Record<string, string> = {
  Maharashtra: 'MH',
  Karnataka: 'KA',
  'Tamil Nadu': 'TN',
  'Madhya Pradesh': 'MP',
  Rajasthan: 'RJ',
  Gujarat: 'GJ',
  'Uttar Pradesh': 'UP',
  Kerala: 'KL',
  Odisha: 'OD',
  Jharkhand: 'JH',
  Chhattisgarh: 'CG',
  'West Bengal': 'WB',
  Delhi: 'DL',
};

// CSV all-India / cross-jurisdiction sentinels — these have no FK; the
// jurisdiction_scope alone carries the row.
const CROSS_JURISDICTION_VALUES = new Set([
  'all-India',
  'national',
  'multi_state',
  'international',
]);

// CSV stakeholder-category letter → the existing public.stakeholders.role enum.
const CATEGORY_TO_ROLE: Record<StakeholderRow['category'], string> = {
  A: 'govt_body', // regulator
  B: 'govt_body', // elected representative
  C: 'individual', // household
  D: 'ngo', // volunteer / activist group
  E: 'corporate', // CSR
  F: 'ngo', // cooperative / SHG
  G: 'ngo', // research / academic
  H: 'ngo', // faith
  I: 'media', // journalism
  J: 'ngo', // international
};

// CLAUDE.md hard rule 10 — PII is column-level. The free-text fields
// `notes`, `mandate_summary`, and `citizen_grievance_channel` enter the
// public `stakeholders` table; reject (don't redact) any row whose
// free-text fields contain PII so a human can confirm.
const PII_FIELDS = ['notes', 'mandate_summary', 'citizen_grievance_channel'] as const;

const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const AADHAAR_RE = /\b\d{4}\s?\d{4}\s?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/;
// Indian mobile = 10 digits starting with 6/7/8/9, not embedded in a longer
// digit run. Tested against the field after stripping common separators so
// `9-876-543-210` and `9876 543 210` are detected. Toll-free helplines
// (`1800110001`) and STD-coded landlines (`02025534900`) start with 1 or 0
// and are correctly NOT flagged.
const INDIAN_MOBILE_RE = /(?<!\d)[6-9]\d{9}(?!\d)/;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Env = 'test' | 'live';

interface ResolvedRow {
  raw: StakeholderRow;
  locality_id: string | null;
  state_code: string | null;
  city_slug: string | null;
  resolved: boolean;
}

interface Manifest {
  seed: string;
  env: Env;
  git_sha: string;
  ran_at: string;
  parsed: number;
  placeholder_dropped: number;
  pii_rejected: number;
  unresolved: number;
  dead_urls: number;
  inserted: number;
  skipped_existing: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAW_DIR = path.join(__dirname, 'raw');
const EXECUTED_DIR = path.join(__dirname, '.executed');
const CSV_PATH = path.join(RAW_DIR, 'stakeholders-cleanliness.csv');

function detectEnv(connStr: string): Env {
  if (connStr.includes(TEST_REF)) return 'test';
  if (connStr.includes(LIVE_REF)) return 'live';
  throw new Error(
    `Cannot derive env from DATABASE_URL — expected the connection string to contain ${TEST_REF} (test) or ${LIVE_REF} (live).`,
  );
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function gitSha(): string {
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

function slugify(s: string, max = 80): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max);
}

function buildSlug(name: string, scope: string, value: string): string {
  return slugify(`${name}-${scope}-${value}`);
}

// Returns the kind of PII detected in `text`, or null. Caller decides what
// to do — this loader rejects the whole row and logs to a sidecar CSV so a
// human can confirm before the row is re-imported.
function detectPii(text: string): 'email' | 'aadhaar' | 'pan' | 'mobile' | null {
  if (EMAIL_RE.test(text)) return 'email';
  if (AADHAAR_RE.test(text)) return 'aadhaar';
  if (PAN_RE.test(text)) return 'pan';
  const digitsOnly = text.replace(/[\s\-_.()]/g, '');
  if (INDIAN_MOBILE_RE.test(digitsOnly)) return 'mobile';
  return null;
}

function findPiiInRow(
  row: StakeholderRow,
): { field: (typeof PII_FIELDS)[number]; kind: NonNullable<ReturnType<typeof detectPii>> } | null {
  for (const field of PII_FIELDS) {
    const value = row[field];
    if (!value) continue;
    const kind = detectPii(value);
    if (kind) return { field, kind };
  }
  return null;
}

// HEAD-check a URL with timeout and bounded redirects. Returns true if the
// response is 2xx/3xx after at most URL_REDIRECT_MAX redirects.
async function urlIsAlive(url: string): Promise<boolean> {
  let current = url;
  for (let hop = 0; hop <= URL_REDIRECT_MAX; hop++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), URL_TIMEOUT_MS);
    try {
      const res = await fetch(current, {
        method: 'HEAD',
        redirect: 'manual',
        signal: ctrl.signal,
        // Pretend to be a normal browser — some govt sites 403 the bare fetch UA.
        headers: { 'user-agent': 'Mozilla/5.0 (compatible; SevaPremi-Seeder/1.0)' },
      });
      if (res.status >= 200 && res.status < 300) return true;
      if (res.status >= 300 && res.status < 400) {
        const next = res.headers.get('location');
        if (!next) return false;
        current = new URL(next, current).toString();
        continue;
      }
      return false;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }
  return false;
}

// Bounded-concurrency map. Preserves input order in the result.
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, idx: number) => Promise<R>,
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) break;
      out[idx] = await fn(items[idx]!, idx);
    }
  });
  await Promise.all(workers);
  return out;
}

function writeCsv(filePath: string, header: string[], rows: string[][]) {
  const escape = (cell: string) => (/[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell);
  const lines = [header.join(','), ...rows.map((r) => r.map(escape).join(','))];
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be set (postgres connection string for Test or Live).');
  }

  const env = detectEnv(databaseUrl);
  const expectedConfirm = `YES_${todayIso()}`;

  if (env === 'live' && process.env.LIVE_SEED_CONFIRM !== expectedConfirm) {
    throw new Error(
      `Refusing to seed Live without LIVE_SEED_CONFIRM=${expectedConfirm} (got "${
        process.env.LIVE_SEED_CONFIRM ?? '<unset>'
      }").`,
    );
  }

  console.info(`[seed] ${SEED_NAME} → env=${env}`);

  const sql = postgres(databaseUrl);
  try {
    await runSeed(sql, env);
  } finally {
    await sql.end();
  }
}

async function runSeed(sql: postgres.Sql, env: Env) {
  // -----------------------------------------------------------------------
  // 1. Parse CSV
  // -----------------------------------------------------------------------
  if (!fs.existsSync(CSV_PATH)) {
    throw new Error(`CSV not found at ${CSV_PATH}`);
  }
  const csvText = fs.readFileSync(CSV_PATH, 'utf8');
  // `relax_column_count_less: true` lets short rows parse with `undefined`
  // for missing trailing fields. The current CSV has two such rows (22 and
  // 35), both `None at <layer>` placeholders that the next step drops, so
  // the laxity is harmless. A row with TOO MANY columns is still an error
  // — that signals a real shape mismatch, not just a trailing-comma typo.
  const rawRecords = parseCsv(csvText, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count_less: true,
  }) as Record<string, string>[];

  const parsed = rawRecords.length;
  console.info(`[seed]   parsed ${parsed} CSV rows`);

  // -----------------------------------------------------------------------
  // 2. Pre-filter placeholder rows on the RAW records (name starts with
  //    "None"). Two CSV rows (22 and 35) are placeholders that also have
  //    shifted columns (one missing comma each). Filtering them out first
  //    means malformed placeholders never reach Zod validation.
  // -----------------------------------------------------------------------
  const nonPlaceholderRaw = rawRecords.filter((r) => !/^None\b/i.test(r.name ?? ''));
  const placeholder_dropped = rawRecords.length - nonPlaceholderRaw.length;
  console.info(`[seed]   placeholder_dropped=${placeholder_dropped}`);

  // Normalise empty strings → undefined, then validate against Zod schema.
  // Schema mismatches at this point are real shape bugs, not stripped
  // placeholder rows.
  const afterPlaceholders: StakeholderRow[] = [];
  for (const r of nonPlaceholderRaw) {
    const cleaned: Record<string, string | undefined> = {};
    for (const [k, v] of Object.entries(r)) {
      cleaned[k] = v === '' ? undefined : v;
    }
    const result = stakeholderRowSchema.safeParse(cleaned);
    if (!result.success) {
      throw new Error(
        `[seed] CSV validation failed for "${r.name}" (${r.jurisdiction_scope}/${r.jurisdiction_value}): ${result.error.message}`,
      );
    }
    afterPlaceholders.push(result.data);
  }

  // -----------------------------------------------------------------------
  // 2b. PII pre-filter — CLAUDE.md hard rule 10. Reject (don't redact) any
  //     row whose `notes`, `mandate_summary`, or `citizen_grievance_channel`
  //     field contains an email / Aadhaar / PAN / Indian-mobile pattern.
  //     One-time CSV is clean today, but the loader will outlive this batch.
  // -----------------------------------------------------------------------
  const piiRejects: { row: StakeholderRow; field: string; kind: string }[] = [];
  const survivors: StakeholderRow[] = [];
  for (const row of afterPlaceholders) {
    const hit = findPiiInRow(row);
    if (hit) {
      piiRejects.push({ row, field: hit.field, kind: hit.kind });
    } else {
      survivors.push(row);
    }
  }
  console.info(`[seed]   pii_rejected=${piiRejects.length}`);
  if (piiRejects.length > 0) {
    const piiPath = path.join(RAW_DIR, 'stakeholders-cleanliness.pii-rejects.csv');
    writeCsv(
      piiPath,
      ['name', 'jurisdiction_scope', 'jurisdiction_value', 'pii_field', 'pii_kind'],
      piiRejects.map((p) => [
        p.row.name,
        p.row.jurisdiction_scope,
        p.row.jurisdiction_value,
        p.field,
        p.kind,
      ]),
    );
    console.info(`[seed]   → wrote ${piiPath}`);
  }

  // -----------------------------------------------------------------------
  // 3. Resolve jurisdiction → location columns
  // -----------------------------------------------------------------------
  const localityRows = await sql<{ id: string; name: string }[]>`
    select id, name from public.localities
  `;
  const localityByLowerName = new Map<string, string>();
  for (const l of localityRows) {
    localityByLowerName.set(l.name.toLowerCase(), l.id);
  }

  const unresolvedRows: StakeholderRow[] = [];
  const resolved: ResolvedRow[] = [];
  for (const row of survivors) {
    const value = row.jurisdiction_value;
    const lower = value.toLowerCase();

    // Priority 1: case-insensitive locality name match.
    const localityId = localityByLowerName.get(lower);
    if (localityId) {
      resolved.push({
        raw: row,
        locality_id: localityId,
        state_code: null,
        city_slug: null,
        resolved: true,
      });
      continue;
    }

    // Priority 2: scope='state' and value is a known Indian state.
    if (row.jurisdiction_scope === 'state' && STATE_CODES[value]) {
      resolved.push({
        raw: row,
        locality_id: null,
        state_code: STATE_CODES[value]!,
        city_slug: null,
        resolved: true,
      });
      continue;
    }

    // Priority 3: scope='city' and value is a hardcoded city.
    if (row.jurisdiction_scope === 'city' && KNOWN_CITY_SLUGS[value]) {
      resolved.push({
        raw: row,
        locality_id: null,
        state_code: null,
        city_slug: KNOWN_CITY_SLUGS[value]!,
        resolved: true,
      });
      continue;
    }

    // Priority 4: cross-jurisdiction sentinel — scope alone carries it.
    // Skipped for scope='locality' because the existing CHECK
    // `stakeholders_locality_scope_requires_locality` demands a non-null
    // locality_id whenever scope='locality'. CSV rows with
    // (scope='locality', value='all-India' | 'multi_state' | …) therefore
    // fall through to unresolved.csv — the right fix is to add a matching
    // localities row, not to relax the CHECK.
    if (CROSS_JURISDICTION_VALUES.has(value) && row.jurisdiction_scope !== 'locality') {
      resolved.push({
        raw: row,
        locality_id: null,
        state_code: null,
        city_slug: null,
        resolved: true,
      });
      continue;
    }

    // Priority 5: unresolved — write to sidecar CSV, skip insert.
    unresolvedRows.push(row);
  }

  console.info(`[seed]   resolved=${resolved.length} unresolved=${unresolvedRows.length}`);

  if (unresolvedRows.length > 0) {
    const unresolvedPath = path.join(RAW_DIR, 'stakeholders-cleanliness.unresolved.csv');
    writeCsv(
      unresolvedPath,
      ['name', 'jurisdiction_scope', 'jurisdiction_value', 'category', 'url', 'reason'],
      unresolvedRows.map((r) => {
        const isLocalityCross =
          r.jurisdiction_scope === 'locality' &&
          CROSS_JURISDICTION_VALUES.has(r.jurisdiction_value);
        return [
          r.name,
          r.jurisdiction_scope,
          r.jurisdiction_value,
          r.category,
          r.url ?? '',
          isLocalityCross
            ? "scope='locality' requires a non-null locality_id (CHECK stakeholders_locality_scope_requires_locality); add a localities row to import"
            : 'no locality / state-code / city-slug / cross-jurisdiction match',
        ];
      }),
    );
    console.info(`[seed]   → wrote ${unresolvedPath}`);
  }

  // -----------------------------------------------------------------------
  // 4. HEAD-check URLs (concurrency 8, 5 s timeout, follow up to 3 redirects)
  // -----------------------------------------------------------------------
  const checkable = resolved.filter((r) => r.raw.url);
  console.info(`[seed]   HEAD-checking ${checkable.length} URLs (concurrency=${URL_CONCURRENCY})…`);

  const aliveFlags = await mapWithConcurrency(checkable, URL_CONCURRENCY, (r) =>
    urlIsAlive(r.raw.url!),
  );

  const deadUrls = new Set<string>();
  for (let i = 0; i < checkable.length; i++) {
    if (!aliveFlags[i]) {
      deadUrls.add(checkable[i]!.raw.url!);
    }
  }
  const deadRows = resolved.filter((r) => r.raw.url && deadUrls.has(r.raw.url));
  const liveRows = resolved.filter((r) => !r.raw.url || !deadUrls.has(r.raw.url));
  console.info(`[seed]   dead_urls=${deadRows.length} live_rows=${liveRows.length}`);

  if (deadRows.length > 0) {
    const deadPath = path.join(RAW_DIR, 'stakeholders-cleanliness.dead-urls.csv');
    writeCsv(
      deadPath,
      ['name', 'jurisdiction_scope', 'jurisdiction_value', 'url', 'reason'],
      deadRows.map((r) => [
        r.raw.name,
        r.raw.jurisdiction_scope,
        r.raw.jurisdiction_value,
        r.raw.url ?? '',
        'HEAD check failed (4xx/5xx/timeout/DNS/too-many-redirects)',
      ]),
    );
    console.info(`[seed]   → wrote ${deadPath}`);
  }

  // -----------------------------------------------------------------------
  // 5. INSERT survivors with ON CONFLICT DO NOTHING
  // -----------------------------------------------------------------------
  let inserted = 0;
  let skipped_existing = 0;

  for (const r of liveRows) {
    const slug = buildSlug(r.raw.name, r.raw.jurisdiction_scope, r.raw.jurisdiction_value);
    const role = CATEGORY_TO_ROLE[r.raw.category];

    let result: { id: string }[];
    try {
      result = await sql<{ id: string }[]>`
        insert into public.stakeholders (
          slug, name, role, jurisdiction_scope, locality_id,
          state, state_code, city_slug, jurisdiction_value, category,
          mandate_summary, primary_lever, citizen_grievance_channel,
          key_programs, website, last_verified_year, notes,
          source, verified, verified_by, verified_at, created_by
        ) values (
          ${slug}, ${r.raw.name}, ${role}, ${r.raw.jurisdiction_scope}, ${r.locality_id},
          ${null}, ${r.state_code}, ${r.city_slug}, ${r.raw.jurisdiction_value}, ${r.raw.category},
          ${r.raw.mandate_summary ?? null}, ${r.raw.primary_lever ?? null}, ${r.raw.citizen_grievance_channel ?? null},
          ${r.raw.key_programs ?? null}, ${r.raw.url ?? null}, ${r.raw.last_active_year ?? null}, ${r.raw.notes ?? null},
          ${SOURCE_TAG}, true, ${EDITORIAL_AUTHOR_ID}, now(), ${EDITORIAL_AUTHOR_ID}
        )
        on conflict (name, jurisdiction_scope, jurisdiction_value) do nothing
        returning id
      `;
    } catch (err) {
      throw new Error(
        `[seed] insert failed for "${r.raw.name}" (${r.raw.jurisdiction_scope}/${r.raw.jurisdiction_value}): ${(err as Error).message}`,
      );
    }

    if (result.length > 0) {
      inserted++;
    } else {
      skipped_existing++;
    }
  }

  console.info(`[seed]   inserted=${inserted} skipped_existing=${skipped_existing}`);

  // -----------------------------------------------------------------------
  // 6. Manifest
  // -----------------------------------------------------------------------
  const manifest: Manifest = {
    seed: SEED_NAME,
    env,
    git_sha: gitSha(),
    ran_at: new Date().toISOString(),
    parsed,
    placeholder_dropped,
    pii_rejected: piiRejects.length,
    unresolved: unresolvedRows.length,
    dead_urls: deadRows.length,
    inserted,
    skipped_existing,
  };

  if (!fs.existsSync(EXECUTED_DIR)) fs.mkdirSync(EXECUTED_DIR, { recursive: true });
  const manifestPath = path.join(EXECUTED_DIR, `${SEED_NAME}.${env}.${manifest.git_sha}.json`);
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.info(`[seed] manifest → ${manifestPath}`);
  console.info(`[seed] ${SEED_NAME} complete.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
