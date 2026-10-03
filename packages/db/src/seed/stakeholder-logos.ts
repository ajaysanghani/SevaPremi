/**
 * Seed solver logo URLs from the companion scraper manifest.
 * Idempotent: only sets logo_url when the column is currently NULL.
 * Warns and exits 0 if the manifest is missing — does not break CI.
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
const SEED_NAME = 'stakeholder-logos-v1';

const MANIFEST_PATH = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'raw',
  'solvers-homepage-v3.json',
);

type SolverEntry = {
  slug: string;
  name: string;
  role: string;
  logo: { local_path: string } | null;
};

type SolverManifest = { solvers: SolverEntry[] };

function parseManifest(raw: unknown): SolverManifest | null {
  if (
    typeof raw !== 'object' ||
    raw === null ||
    !Array.isArray((raw as Record<string, unknown>).solvers)
  ) {
    return null;
  }
  const solvers = (raw as Record<string, unknown[]>).solvers ?? [];
  for (const s of solvers) {
    if (typeof s !== 'object' || s === null) return null;
    const entry = s as Record<string, unknown>;
    if (typeof entry.slug !== 'string') return null;
    if (typeof entry.name !== 'string') return null;
    if (typeof entry.role !== 'string') return null;
    if (entry.logo !== null && typeof entry.logo !== 'object') return null;
  }
  return raw as SolverManifest;
}

async function main() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    console.warn(
      `[seed] ${SEED_NAME}: manifest not found at ${MANIFEST_PATH} — skipping logo seed. Run the scraper to generate it.`,
    );
    process.exit(0);
  }

  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
  } catch (err) {
    console.warn(
      `[seed] ${SEED_NAME}: failed to parse manifest JSON — ${err instanceof Error ? err.message : String(err)}. Skipping.`,
    );
    process.exit(0);
  }

  const parsed = parseManifest(raw);
  if (!parsed) {
    console.warn(`[seed] ${SEED_NAME}: manifest failed validation (unexpected shape). Skipping.`);
    process.exit(0);
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';
  const solvers = parsed.solvers.filter((s) => s.logo !== null);
  console.info(`[seed] ${SEED_NAME}: ${solvers.length} entries with logos`);

  const sql = postgres(process.env.DATABASE_URL!);

  try {
    let upserted = 0;
    let skipped = 0;

    for (const solver of solvers) {
      const logoUrl = `${appUrl}${solver.logo!.local_path}`;

      const result = await sql`
        update public.stakeholders
        set logo_url = ${logoUrl}
        where slug = ${solver.slug}
          and logo_url is null
        returning id
      `;

      if (result.length > 0) {
        upserted++;
        console.info(`[seed]   set logo: ${solver.slug}`);
      } else {
        const exists = await sql`
          select id from public.stakeholders where slug = ${solver.slug}
        `;
        if (exists.length === 0) {
          console.warn(`[seed]   no stakeholder row for slug: ${solver.slug} — skipping`);
        } else {
          skipped++;
        }
      }
    }

    console.info(`[seed] ${SEED_NAME}: ${upserted} updated, ${skipped} already had logo`);

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';

    await sql`
      insert into seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${upserted})
      on conflict (seed_name) do update set
        ran_at    = now(),
        ran_by    = excluded.ran_by,
        row_count = excluded.row_count
    `;

    const manifestDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '.executed');
    fs.mkdirSync(manifestDir, { recursive: true });

    let gitSha: string;
    try {
      gitSha = execSync('git rev-parse HEAD', { cwd: process.cwd(), encoding: 'utf-8' }).trim();
    } catch {
      gitSha = 'unknown';
    }

    const env = process.env.SEED_LIVE === '1' ? 'live' : 'test';
    const executedPath = path.join(manifestDir, `stakeholder-logos.${env}.${gitSha}.json`);
    fs.writeFileSync(
      executedPath,
      JSON.stringify(
        { seed: SEED_NAME, env, gitSha, upserted, skipped, ranAt: new Date().toISOString() },
        null,
        2,
      ),
    );

    console.info(`[seed] ${SEED_NAME} complete. Manifest: ${executedPath}`);
    await sql.end();
  } catch (err) {
    await sql.end();
    throw err;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
