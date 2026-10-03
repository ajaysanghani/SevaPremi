/**
 * Seed 5 editorial events — meetups happening across the pilot localities.
 *
 * Hosted by the SevaPremi Editorial Team (UUID e0000000-...-0001) so the
 * /events page has real rows the day it ships. These promote the static
 * fixtures previously in apps/web/lib/circles/fixtures.ts (CIRCLE_EVENTS)
 * into real rows. The circleSlug link is dropped — neither action_circle
 * nor local_circle tables exist yet, so `linked_circle_*` is left null.
 *
 * Idempotent: every INSERT uses ON CONFLICT to refresh content but never
 * duplicate. Deterministic UUIDs let later seeds reference these rows.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:editorial-events          (Test)
 *   pnpm --filter @sevapremi/db seed:editorial-events:live     (Live)
 *
 * Schema sources of truth:
 * - supabase/migrations/20260519000010_events.sql        (events)
 * - supabase/migrations/20260520000010_events_rsvps.sql  (events_rsvps)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'editorial-events-v2';

// Canonical editorial identity. Matches the other editorial seeds. The
// profile is assumed to exist on the target DB; ensured below.
const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

// Deterministic UUIDs. Stable across re-runs so future seeds (RSVPs,
// stories) can reference these rows without lookups.
const EVENT_IDS = {
  potluckTiruJun: 'e1300000-0000-0000-0000-000000000001',
  openMicBirJun: 'e1300000-0000-0000-0000-000000000002',
  boardGameBirMay: 'e1300000-0000-0000-0000-000000000003',
  travelJaipurJul: 'e1300000-0000-0000-0000-000000000004',
  devotionalTiruJun: 'e1300000-0000-0000-0000-000000000005',
} as const;

interface EventSeed {
  id: string;
  slug: string;
  title: string;
  description_md: string;
  locality_slug: string; // resolved to locality_id at runtime
  starts_at: string; // ISO 8601 with offset
  ends_at: string | null;
  max_attendees: number | null;
}

const EVENTS: EventSeed[] = [
  {
    id: EVENT_IDS.potluckTiruJun,
    slug: 'tiruvannamalai-potluck-june',
    title: 'June Street Potluck',
    description_md:
      'One shared table, many kitchens. Bring a dish, meet the street, and no one cooks alone on a Sunday.',
    locality_slug: 'tiruvannamalai',
    starts_at: '2026-06-07T12:30:00+05:30',
    ends_at: '2026-06-07T15:00:00+05:30',
    max_attendees: null,
  },
  {
    id: EVENT_IDS.openMicBirJun,
    slug: 'bir-open-mic-june',
    title: 'Open Mic Under the Stars',
    description_md:
      'Poetry, stand-up, acoustic sets, first drafts — a warm low-stakes stage for anyone with something to share.',
    locality_slug: 'bir',
    starts_at: '2026-06-14T18:00:00+05:30',
    ends_at: '2026-06-14T21:00:00+05:30',
    max_attendees: 60,
  },
  {
    id: EVENT_IDS.boardGameBirMay,
    slug: 'bir-board-game-night-may',
    title: 'Board Game Night',
    description_md:
      'Evening of carrom, chess, Catan and cards. Bring a game, learn a game, stay off the screen.',
    locality_slug: 'bir',
    starts_at: '2026-05-31T17:30:00+05:30',
    ends_at: '2026-05-31T20:30:00+05:30',
    max_attendees: 30,
  },
  {
    id: EVENT_IDS.travelJaipurJul,
    slug: 'jaipur-travel-together-monsoon-trip',
    title: 'Monsoon Weekend to Bundi',
    description_md:
      'A weekend trip with vetted neighbours — split costs, share driving, travel safer. Departure Saturday morning, return Sunday evening.',
    locality_slug: 'jaipur',
    starts_at: '2026-07-04T06:00:00+05:30',
    ends_at: '2026-07-05T20:00:00+05:30',
    max_attendees: 18,
  },
  {
    id: EVENT_IDS.devotionalTiruJun,
    slug: 'tiruvannamalai-devotional-music-fullmoon',
    title: 'Full Moon Bhajan Evening',
    description_md:
      'Bhajan and kirtan under the Girivalam full moon — all faiths and instruments welcome. Come to sing or just to listen.',
    locality_slug: 'tiruvannamalai',
    starts_at: '2026-06-29T19:00:00+05:30',
    ends_at: '2026-06-29T22:00:00+05:30',
    max_attendees: null,
  },
];

// =============================================================================
// INSERT
// =============================================================================

async function ensureEditorialProfile(sql: postgres.Sql) {
  // Defensive — if the profile already exists from another seed, no-op.
  await sql`
    insert into public.profiles (id, username)
    values (${EDITORIAL_AUTHOR_ID}, 'editorial')
    on conflict do nothing
  `;
}

async function insertEvent(sql: postgres.Sql, ev: EventSeed): Promise<boolean> {
  // Resolve locality_slug → locality_id. If the locality is missing on the
  // target DB, skip this event with a warning (rather than fail the whole
  // seed) — keeps the seed forgiving across envs where seeded localities
  // may differ.
  const [loc] = await sql<{ id: string }[]>`
    select id from public.localities where slug = ${ev.locality_slug} limit 1
  `;
  if (!loc) {
    console.warn(`[seed] skipping ${ev.slug} — locality '${ev.locality_slug}' not found`);
    return false;
  }

  await sql`
    insert into public.events (
      id, slug, title, description_md, locality_id,
      starts_at, ends_at, host_id, host_type, visibility, status, max_attendees
    ) values (
      ${ev.id}, ${ev.slug}, ${ev.title}, ${ev.description_md}, ${loc.id},
      ${ev.starts_at}, ${ev.ends_at}, ${EDITORIAL_AUTHOR_ID}, 'profile', 'public', 'scheduled', ${ev.max_attendees}
    )
    on conflict (slug) do update set
      title = excluded.title,
      description_md = excluded.description_md,
      starts_at = excluded.starts_at,
      ends_at = excluded.ends_at,
      max_attendees = excluded.max_attendees,
      -- Re-running on Live should not revive a cancelled event.
      status = case
        when public.events.status = 'cancelled' then 'cancelled'
        when public.events.status = 'completed' then 'completed'
        else 'scheduled'
      end,
      updated_at = now()
  `;
  return true;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL env var required');
  }

  const sql = postgres(databaseUrl);

  try {
    await ensureEditorialProfile(sql);

    let count = 0;
    for (const ev of EVENTS) {
      const ok = await insertEvent(sql, ev);
      if (ok) {
        console.info(`[seed] event upserted: ${ev.slug}`);
        count++;
      }
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${count})
      on conflict (seed_name) do update set
        ran_at = now(),
        ran_by = excluded.ran_by,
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
    const manifestPath = path.join(manifestDir, `editorial-events.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          rowCount: count,
          events: EVENTS.length,
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${count}/${EVENTS.length} events. Manifest: ${manifestPath}`,
    );
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
