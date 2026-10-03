/**
 * Seed the circle_formats catalog — the curated "movies" (formats) that run as
 * local chapters across India. 8 Sneh Milan + 8 Samaj Vikas. (P3.11 · ADR 013)
 *
 * Also backfills format_id on the 14 editorial local_circles seeded by
 * src/seed/local-circles.ts, matching by slug.
 *
 * Prerequisites (for the backfill to hit anything):
 *   pnpm --filter @sevapremi/db seed:local-circles
 *
 * Idempotent: ON CONFLICT (slug) DO NOTHING; backfill only sets null format_id.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:circle-formats        (Test)
 *   pnpm --filter @sevapremi/db seed:circle-formats:live   (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'circle-formats-v1';
const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

// Deterministic format UUIDs — cf-prefix, reserved for circle-format seeds.
const FORMATS = [
  // ---- Sneh Milan (community gatherings) -----------------------------------
  {
    id: 'cf000000-0000-0000-0000-000000000001',
    slug: 'reading-circle',
    unit: 'sevamilan',
    name: 'Reading Circle',
    icon: 'book-open',
    tagline: 'A book a month, shared over chai',
    description_md:
      'Neighbours pick a book, read at their own pace, and meet to talk it over. Fiction, ideas, local history — all welcome.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000002',
    slug: 'movie-circle',
    unit: 'sevamilan',
    name: 'Movie Circle',
    icon: 'clapperboard',
    tagline: 'Community screenings + a conversation after',
    description_md:
      'World cinema, indie shorts and documentaries screened together, with a discussion over chai afterwards.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000003',
    slug: 'potluck',
    unit: 'sevamilan',
    name: 'Potluck',
    icon: 'utensils',
    tagline: 'One table, many kitchens',
    description_md:
      'Bring a dish, meet the street, and no one cooks alone on a Sunday. A shared meal that turns neighbours into friends.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000004',
    slug: 'ridesharing',
    unit: 'sevamilan',
    name: 'Ridesharing',
    icon: 'car',
    tagline: 'Pool the school run and the commute',
    description_md:
      'Verified neighbours pool school runs and office commutes — fewer cars, lower bills, friendlier mornings.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000005',
    slug: 'safe-sharing',
    unit: 'sevamilan',
    name: 'Safe Sharing',
    icon: 'package',
    tagline: 'Lend, borrow, pass it on',
    description_md:
      'A trusted space to lend, borrow and pass on tools, gear and baby things instead of buying new.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000006',
    slug: 'board-game',
    unit: 'sevamilan',
    name: 'Board Game Circle',
    icon: 'dices',
    tagline: 'Carrom, chess, Catan and cards',
    description_md:
      'Evenings of board games and cards. Bring a game, learn a game, stay off the screen.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000007',
    slug: 'open-mic',
    unit: 'sevamilan',
    name: 'Open Mic',
    icon: 'mic',
    tagline: 'A warm, low-stakes stage',
    description_md:
      'Poetry, stand-up, acoustic sets and first drafts. A friendly stage for anyone with something to share.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000008',
    slug: 'travel-together',
    unit: 'sevamilan',
    name: 'Travel Together',
    icon: 'map',
    tagline: 'Vetted neighbours, shared journeys',
    description_md:
      'Plan weekend trips and longer journeys with vetted neighbours — split costs, share driving, travel safer.',
  },
  // ---- Samaj Vikas (self-development practices) -------------------------------
  {
    id: 'cf000000-0000-0000-0000-000000000101',
    slug: 'meditation',
    unit: 'swavikas',
    name: 'Meditation',
    icon: 'flower-2',
    tagline: 'A quiet sit, together',
    description_md:
      'Guided and silent sittings for beginners and long-time practitioners. Secular, gentle, every morning.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000102',
    slug: 'yoga',
    unit: 'swavikas',
    name: 'Yoga',
    icon: 'person-standing',
    tagline: 'Breath, posture, steadiness',
    description_md:
      'Asana and pranayama for every level. Move, breathe and build a daily practice with neighbours.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000103',
    slug: 'jeevan-vidya',
    unit: 'swavikas',
    name: 'Jeevan Vidya',
    icon: 'sparkles',
    tagline: 'The art of living, examined together',
    description_md:
      'Dialogue-based shivirs exploring relationships, harmony and a coherent understanding of living well.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000104',
    slug: 'de-addiction',
    unit: 'swavikas',
    name: 'De-addiction Support',
    icon: 'heart-handshake',
    tagline: 'Recovery, walked alongside',
    description_md:
      'A confidential peer-support circle for people and families working through addiction, recovery and relapse.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000105',
    slug: 'minimalism',
    unit: 'swavikas',
    name: 'Minimalism',
    icon: 'box',
    tagline: 'Own less, live more',
    description_md:
      'Declutter together, swap what you no longer need, and practise owning less but living more.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000106',
    slug: 'fitness',
    unit: 'swavikas',
    name: 'Morning Fitness',
    icon: 'dumbbell',
    tagline: 'Show up, every level welcome',
    description_md:
      'Park workouts, group runs and sunrise movement. Every level welcome — the only rule is showing up.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000107',
    slug: 'healthy-food',
    unit: 'swavikas',
    name: 'Healthy Food',
    icon: 'salad',
    tagline: 'Local, seasonal, well-cooked',
    description_md:
      'Local, seasonal, millet-forward cooking. Share recipes, source from nearby farms, eat well together.',
  },
  {
    id: 'cf000000-0000-0000-0000-000000000108',
    slug: 'devotional-music',
    unit: 'swavikas',
    name: 'Devotional Music',
    icon: 'music',
    tagline: 'Bhajan and kirtan, open to all',
    description_md:
      'Evening bhajan and kirtan sessions open to all faiths and instruments. Come to sing or just to listen.',
  },
] as const;

// Best-effort backfill: existing editorial circle slug → format slug.
const CIRCLE_TO_FORMAT: Record<string, string> = {
  'auroville-reading-circle': 'reading-circle',
  'bir-movie-circle': 'movie-circle',
  'tiruvannamalai-potluck-circle': 'potluck',
  'guwahati-ridesharing-circle': 'ridesharing',
  'dharamshala-safe-sharing-circle': 'safe-sharing',
  'guwahati-de-addiction-circle': 'de-addiction',
  'bir-board-game-circle': 'board-game',
  'auroville-minimalism-circle': 'minimalism',
  'jaipur-fitness-circle': 'fitness',
  'tiruvannamalai-healthy-food-circle': 'healthy-food',
  'dharamshala-meditation-circle': 'meditation',
  'tiruvannamalai-devotional-music-circle': 'devotional-music',
  'bir-open-mic-circle': 'open-mic',
  'jaipur-travel-together-circle': 'travel-together',
};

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

  for (const f of FORMATS) {
    await sql`
      insert into public.circle_formats
        (id, slug, unit, name, tagline, description_md, icon, sort_order,
         status, pricing_model, created_by)
      values (
        ${f.id}, ${f.slug}, ${f.unit}, ${f.name}, ${f.tagline},
        ${f.description_md}, ${f.icon}, 0,
        'active', 'free', ${EDITORIAL_AUTHOR_ID}
      )
      on conflict (slug) do nothing
    `;
    console.log(`  ✓ ${f.unit}/${f.slug}`);
  }

  console.log(`[${SEED_NAME}] inserted ${FORMATS.length} formats (idempotent)`);

  // Backfill existing circles' format_id (only where still null).
  let linked = 0;
  for (const [circleSlug, formatSlug] of Object.entries(CIRCLE_TO_FORMAT)) {
    const res = await sql`
      update public.local_circles lc
      set format_id = cf.id
      from public.circle_formats cf
      where cf.slug = ${formatSlug}
        and lc.slug = ${circleSlug}
        and lc.format_id is null
    `;
    if (res.count > 0) linked += res.count;
  }
  console.log(`[${SEED_NAME}] linked ${linked} existing circle(s) to a format`);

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
      formats: FORMATS.length,
      linked,
    }),
  );

  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
