/**
 * Seed cover images for the first 10 editorial problems.
 * Uses Picsum Photos (free, no API key, deterministic by seed word).
 * storage_path is a virtual editorial/covers path; public_url is the real image.
 *
 * Run with: SEED_LIVE=1 pnpm db:seed:images:live
 *           pnpm db:seed:images
 */

import postgres from 'postgres';

const EDITORIAL_AUTHOR_ID = process.env.SEED_EDITORIAL_AUTHOR_ID!;
if (!EDITORIAL_AUTHOR_ID) throw new Error('SEED_EDITORIAL_AUTHOR_ID env var required');

const SEED_NAME = 'editorial-images-v2';

const COVERS: Array<{ slug: string; picsum_seed: string; alt_text: string }> = [
  {
    slug: 'auroville-plastic-waste-beach',
    picsum_seed: 'beach-waste',
    alt_text: 'Plastic waste scattered along a coastal area near the beach approach road',
  },
  {
    slug: 'tiru-girivalam-road-lighting',
    picsum_seed: 'dark-road',
    alt_text: 'Dimly lit road at night illustrating lack of street lighting on the Girivalam path',
  },
  {
    slug: 'dharamshala-mcleodganj-sewage-overflow',
    picsum_seed: 'urban-drain',
    alt_text: 'Overflowing storm drain in a market street',
  },
  {
    slug: 'bir-paragliding-valley-groundwater',
    picsum_seed: 'valley-nature',
    alt_text: 'Scenic Bir valley with paragliders, illustrating tourism pressure on groundwater',
  },
  {
    slug: 'guwahati-plastic-brahmaputra-bank',
    picsum_seed: 'river-bank',
    alt_text: 'Plastic debris accumulating along a river embankment',
  },
  {
    slug: 'meghalaya-cherrapunji-water-paradox',
    picsum_seed: 'rain-mist',
    alt_text: 'Heavy mist and rainfall over hills — Cherrapunji paradox of rain yet water scarcity',
  },
  {
    slug: 'nagaland-kohima-plastic-ban-enforcement',
    picsum_seed: 'market-street',
    alt_text: 'Busy market vendors still using plastic despite the state ban',
  },
  {
    slug: 'patdi-block-open-defecation-school',
    picsum_seed: 'rural-school',
    alt_text: 'Government school building in a rural block — toilet facilities non-functional',
  },
  {
    slug: 'bengaluru-ward-13-streetlight-outage',
    picsum_seed: 'dark-street',
    alt_text: 'Dark service road with non-functional streetlights',
  },
  {
    slug: 'pune-ward-hadapsar-waterlogging-road',
    picsum_seed: 'flooded-road',
    alt_text: 'Flooded road with vehicles stranded during monsoon',
  },
];

function picsumUrl(seed: string): string {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/800/500`;
}

async function main() {
  const sql = postgres(process.env.DATABASE_URL!);

  try {
    const existing = await sql`select seed_name from seed_runs where seed_name = ${SEED_NAME}`;
    if (existing.length > 0) {
      console.info(`[seed] ${SEED_NAME} already ran — skipping.`);
      await sql.end();
      return;
    }

    let count = 0;

    for (const cover of COVERS) {
      const rows = await sql`select id from posts where slug = ${cover.slug} limit 1`;
      if (!rows.length) {
        console.warn(`[seed] post not found: ${cover.slug} — skipping`);
        continue;
      }
      const postId: string = rows[0]!.id;

      await sql`
        insert into post_media (
          post_id, kind, storage_path, public_url, alt_text, position, created_by
        ) values (
          ${postId},
          'image',
          ${'editorial/covers/' + cover.slug + '.jpg'},
          ${picsumUrl(cover.picsum_seed)},
          ${cover.alt_text},
          0,
          ${EDITORIAL_AUTHOR_ID}
        )
        on conflict do nothing
      `;

      count++;
      console.info(`[seed] image → ${cover.slug}`);
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';

    await sql`
      insert into seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${count})
      on conflict (seed_name) do update set
        ran_at    = now(),
        ran_by    = excluded.ran_by,
        row_count = excluded.row_count
    `;

    console.info(`[seed] ${SEED_NAME} complete — ${count} images seeded.`);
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
