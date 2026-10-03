/**
 * Seed the 4 canonical SevaPremi governance bodies.
 *
 * These are [fwd] config rows — schema is live from P3.0/identity-roles;
 * the public /councils surface ships in P3.5. Seeding now so P3.5 has data
 * to work with and preview deploys render the governance page correctly.
 *
 * Idempotent: ON CONFLICT (slug) DO NOTHING.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:governance-bodies          (Test)
 *   pnpm --filter @sevapremi/db seed:governance-bodies:live     (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'governance-bodies-v1';

interface GovernanceBodySeed {
  id: string;
  slug: string;
  name: string;
  scope: 'state' | 'india' | 'nri' | 'global';
}

// Deterministic UUIDs — stable across envs so future FK references don't drift.
const GOVERNANCE_BODIES: GovernanceBodySeed[] = [
  {
    id: '20000000-0000-0000-0000-000000000001',
    slug: 'state-council',
    name: 'State Council',
    scope: 'state',
  },
  {
    id: '20000000-0000-0000-0000-000000000002',
    slug: 'india-council',
    name: 'India Council',
    scope: 'india',
  },
  {
    id: '20000000-0000-0000-0000-000000000003',
    slug: 'nri-council',
    name: 'NRI Council',
    scope: 'nri',
  },
  {
    id: '20000000-0000-0000-0000-000000000004',
    slug: 'global-advisory',
    name: 'Global Advisory Council',
    scope: 'global',
  },
];

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL env var required');
  }

  const sql = postgres(databaseUrl);

  try {
    let count = 0;
    for (const body of GOVERNANCE_BODIES) {
      await sql`
        insert into public.governance_bodies (id, slug, name, scope)
        values (${body.id}, ${body.slug}, ${body.name}, ${body.scope})
        on conflict (slug) do nothing
      `;
      console.info(`[seed] governance_body upserted: ${body.slug}`);
      count++;
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${count})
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
      if (!/^[0-9a-f]{7,}$/.test(gitSha)) {
        throw new Error(`Invalid git SHA format: ${gitSha}`);
      }
    } catch (err) {
      console.error(
        `[seed] Failed to resolve git SHA: ${err instanceof Error ? err.message : String(err)}`,
      );
      throw new Error(
        'Cannot write seed manifest without valid git SHA. Ensure you are in a git repository.',
      );
    }

    const env = process.env.SEED_LIVE === '1' ? 'live' : 'test';
    const manifestPath = path.join(manifestDir, `governance-bodies.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          rowCount: count,
          bodies: GOVERNANCE_BODIES.length,
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${count}/${GOVERNANCE_BODIES.length} bodies. Manifest: ${manifestPath}`,
    );
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
