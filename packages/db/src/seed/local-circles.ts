/**
 * Seed 14 editorial Local Circles from the fixture data.
 *
 * Prerequisites:
 *   pnpm --filter @sevapremi/db seed:pilot-localities
 *
 * Idempotent: ON CONFLICT (id) DO NOTHING.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:local-circles        (Test)
 *   pnpm --filter @sevapremi/db seed:local-circles:live   (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'local-circles-v1';
const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

// Deterministic locality UUIDs — from pilot-localities seed.
const LOCALITY = {
  auroville: '10000000-0000-0000-0000-000000000001',
  tiruvannamalai: '10000000-0000-0000-0000-000000000002',
  dharamshala: '10000000-0000-0000-0000-000000000003',
  bir: '10000000-0000-0000-0000-000000000004',
  guwahati: '10000000-0000-0000-0000-000000000005',
  jaipur: '10000000-0000-0000-0000-000000000012',
} as const;

// Deterministic circle UUIDs — b0-prefix, reserved for local-circle seeds.
const CIRCLES = [
  {
    id: 'b0000000-0000-0000-0000-000000000001',
    slug: 'auroville-reading-circle',
    name: 'Auroville Reading Circle',
    locality: 'auroville',
    description_md:
      'Neighbours meet to share a book a month and talk it over chai. Fiction, ideas, local history — all welcome.',
    member_count: 34,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000002',
    slug: 'bir-movie-circle',
    name: 'Bir Movie Circle',
    locality: 'bir',
    description_md:
      'Monthly community screenings — world cinema, indie shorts, documentaries — with a discussion over chai afterwards.',
    member_count: 24,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000003',
    slug: 'tiruvannamalai-potluck-circle',
    name: 'Tiruvannamalai Potluck Circle',
    locality: 'tiruvannamalai',
    description_md:
      'One shared table, many kitchens. Bring a dish, meet the street, and no one cooks alone on a Sunday.',
    member_count: 58,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000004',
    slug: 'guwahati-ridesharing-circle',
    name: 'Guwahati Ridesharing Circle',
    locality: 'guwahati',
    description_md:
      'Verified neighbours pool school runs and office commutes — fewer cars, lower bills, friendlier mornings.',
    member_count: 41,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000005',
    slug: 'dharamshala-safe-sharing-circle',
    name: 'Dharamshala Safe Sharing Circle',
    locality: 'dharamshala',
    description_md:
      'A trusted space to lend, borrow, and pass on tools, gear, and baby things instead of buying new.',
    member_count: 27,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000006',
    slug: 'guwahati-de-addiction-circle',
    name: 'Guwahati De-addiction Support Circle',
    locality: 'guwahati',
    description_md:
      'A confidential peer-support circle for people and families working through addiction, recovery, and relapse.',
    member_count: 19,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000007',
    slug: 'bir-board-game-circle',
    name: 'Bir Board Game Circle',
    locality: 'bir',
    description_md:
      'Evenings of carrom, chess, Catan and cards. Bring a game, learn a game, stay off the screen.',
    member_count: 22,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000008',
    slug: 'auroville-minimalism-circle',
    name: 'Auroville Minimalism Circle',
    locality: 'auroville',
    description_md:
      'Declutter together, swap what you no longer need, and practise owning less but living more.',
    member_count: 16,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000009',
    slug: 'jaipur-fitness-circle',
    name: 'Jaipur Morning Fitness Circle',
    locality: 'jaipur',
    description_md:
      'Park workouts, group runs, and yoga at sunrise. Every level welcome — the only rule is showing up.',
    member_count: 63,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000010',
    slug: 'tiruvannamalai-healthy-food-circle',
    name: 'Tiruvannamalai Healthy Food Circle',
    locality: 'tiruvannamalai',
    description_md:
      'Local, seasonal, millet-forward cooking. Share recipes, source from nearby farms, eat well together.',
    member_count: 38,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000011',
    slug: 'dharamshala-meditation-circle',
    name: 'Dharamshala Meditation Circle',
    locality: 'dharamshala',
    description_md:
      'A quiet, secular sit every morning. Guided and silent sessions for beginners and long-time practitioners.',
    member_count: 45,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000012',
    slug: 'tiruvannamalai-devotional-music-circle',
    name: 'Tiruvannamalai Devotional Music Circle',
    locality: 'tiruvannamalai',
    description_md:
      'Evening bhajan and kirtan sessions open to all faiths and instruments. Come to sing or just to listen.',
    member_count: 52,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000013',
    slug: 'bir-open-mic-circle',
    name: 'Bir Open Mic Circle',
    locality: 'bir',
    description_md:
      'Poetry, stand-up, acoustic sets, first drafts. A warm, low-stakes stage for anyone with something to share.',
    member_count: 31,
  },
  {
    id: 'b0000000-0000-0000-0000-000000000014',
    slug: 'jaipur-travel-together-circle',
    name: 'Jaipur Travel Together Circle',
    locality: 'jaipur',
    description_md:
      'Plan weekend trips and longer journeys with vetted neighbours — split costs, share driving, travel safer.',
    member_count: 29,
  },
] as const;

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
const IS_LIVE = process.env.SEED_LIVE === '1';
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) throw new Error('DATABASE_URL not set');

const sql = postgres(DB_URL, { max: 1 });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST_DIR = path.join(__dirname, '.executed');

async function main() {
  console.log(`[${SEED_NAME}] env=${IS_LIVE ? 'live' : 'test'}`);

  for (const c of CIRCLES) {
    await sql`
      insert into public.local_circles
        (id, slug, name, description_md, locality_id, membership_fee_yearly,
         is_active, member_count, created_by)
      values (
        ${c.id}, ${c.slug}, ${c.name}, ${c.description_md},
        ${LOCALITY[c.locality]}, 365,
        true, ${c.member_count},
        ${EDITORIAL_AUTHOR_ID}
      )
      on conflict (id) do nothing
    `;
    console.log(`  ✓ ${c.slug}`);
  }

  console.log(`[${SEED_NAME}] inserted ${CIRCLES.length} circles (idempotent)`);

  // Write manifest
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
    JSON.stringify({
      seed: SEED_NAME,
      env: IS_LIVE ? 'live' : 'test',
      sha: gitSha,
      count: CIRCLES.length,
    }),
  );

  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
