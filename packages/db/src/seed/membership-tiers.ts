/**
 * Seed the base SevaPremi membership tier (₹365 / year).
 *
 * Idempotent: ON CONFLICT (id) DO NOTHING.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:membership-tiers        (Test)
 *   pnpm --filter @sevapremi/db seed:membership-tiers:live   (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'membership-tiers-v1';

const TIERS = [
  {
    id: 'f0000000-0000-0000-0000-000000000001',
    slug: 'base',
    name: 'SevaPremi Base',
    price_paise: 36500, // ₹365
    interval_days: 365,
    features: ['Join Action Circles', 'Join Local Circles', 'Invite friends & earn points'],
    is_active: 'true',
    sort_order: 1,
  },
] as const;

const IS_LIVE = process.env.SEED_LIVE === '1';
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) throw new Error('DATABASE_URL not set');

const sql = postgres(DB_URL, { max: 1 });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST_DIR = path.join(__dirname, '.executed');

async function main() {
  console.log(`[${SEED_NAME}] env=${IS_LIVE ? 'live' : 'test'}`);

  for (const t of TIERS) {
    await sql`
      insert into public.membership_tiers
        (id, slug, name, price_paise, interval_days, features, is_active, sort_order)
      values (
        ${t.id}, ${t.slug}, ${t.name}, ${t.price_paise}, ${t.interval_days},
        ${t.features as unknown as string[]}, 'true', ${t.sort_order}
      )
      on conflict (id) do nothing
    `;
    console.log(`  ✓ ${t.slug}`);
  }
  console.log(`[${SEED_NAME}] inserted ${TIERS.length} tier(s)`);

  const gitSha = (() => {
    try {
      return execSync('git rev-parse --short HEAD', { stdio: ['pipe', 'pipe', 'pipe'] })
        .toString()
        .trim();
    } catch {
      return 'unknown';
    }
  })();

  fs.mkdirSync(MANIFEST_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(MANIFEST_DIR, `${SEED_NAME}.${IS_LIVE ? 'live' : 'test'}.${gitSha}.json`),
    JSON.stringify({ seed: SEED_NAME, env: IS_LIVE ? 'live' : 'test', sha: gitSha }),
  );

  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
