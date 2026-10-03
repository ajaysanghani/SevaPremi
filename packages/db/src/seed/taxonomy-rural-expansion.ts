/**
 * Taxonomy rural expansion (P4.1.1).
 *
 * The existing 14-category / 63-tag catalog (problem-categories.ts,
 * approved-tags.ts) is metro-biased — villages and hill/coastal tourism
 * towns have nothing to select. This seed adds:
 *
 *   a. A new top-level category `agriculture` + 8 subs.
 *   b. 7 new subs on 4 existing top-level categories.
 *   c. 29 new tags across 5 groups (agriculture-rural, hill-tourism,
 *      coastal, arid-salt, remote-connectivity), en-only i18n (i18n
 *      postponement — see docs/i18n-postponed.md).
 *
 * Idempotent: ON CONFLICT (slug | canonical_tag) DO NOTHING.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:taxonomy-rural-expansion         (Test)
 *   pnpm --filter @sevapremi/db seed:taxonomy-rural-expansion:live    (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'taxonomy-rural-expansion-v1';

interface CategorySeed {
  id: string;
  slug: string;
  parentId: string | null;
  label: string;
  icon: string | null;
  sensitive: boolean;
  displayOrder: number;
}

interface TagSeed {
  id: string;
  canonicalTag: string;
  aliases: string[];
  category: string;
  en: string;
}

// Continues the deterministic UUID namespaces from problem-categories.ts
// (categories: prefix 2000, p=1..14 already used there — p=15 is fresh) and
// approved-tags.ts (tags: prefix 3000, n=1..63 already used — n=64+ is fresh).
const pid = (p: number) => `20000000-0000-0000-0000-${String(p).padStart(12, '0')}`;
const sub = (p: number, c: number) =>
  `20000000-0000-0000-${String(p).padStart(4, '0')}-${String(c).padStart(12, '0')}`;
const tid = (n: number) => `30000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

// Existing top-level category ids this seed attaches new subs to
// (problem-categories.ts TOP array order: 4=waste-environment,
// 9=livelihood, 2=water-sanitation, 13=disaster-emergency).
const EXISTING_PARENT = {
  wasteEnvironment: pid(4),
  livelihood: pid(9),
  waterSanitation: pid(2),
  disasterEmergency: pid(13),
};

// ---------------------------------------------------------------------------
// a. New top-level category `agriculture` + 8 subs
// ---------------------------------------------------------------------------
const AGRICULTURE_TOP: CategorySeed = {
  id: pid(15),
  slug: 'agriculture',
  parentId: null,
  label: 'Agriculture & Farming',
  icon: 'wheat',
  sensitive: false,
  displayOrder: 150,
};

const AGRICULTURE_SUBS: CategorySeed[] = [
  {
    id: sub(15, 1),
    slug: 'irrigation-farm-water',
    parentId: pid(15),
    label: 'Irrigation & Farm Water',
    icon: null,
    sensitive: false,
    displayOrder: 1,
  },
  {
    id: sub(15, 2),
    slug: 'crop-loss-compensation',
    parentId: pid(15),
    label: 'Crop Loss Compensation',
    icon: null,
    sensitive: false,
    displayOrder: 2,
  },
  {
    id: sub(15, 3),
    slug: 'soil-health-inputs',
    parentId: pid(15),
    label: 'Soil Health & Inputs',
    icon: null,
    sensitive: false,
    displayOrder: 3,
  },
  {
    id: sub(15, 4),
    slug: 'market-access-msp',
    parentId: pid(15),
    label: 'Market Access & MSP',
    icon: null,
    sensitive: false,
    displayOrder: 4,
  },
  {
    id: sub(15, 5),
    slug: 'land-records-disputes',
    parentId: pid(15),
    label: 'Land Records & Disputes',
    icon: null,
    sensitive: false,
    displayOrder: 5,
  },
  {
    id: sub(15, 6),
    slug: 'animal-husbandry',
    parentId: pid(15),
    label: 'Animal Husbandry',
    icon: null,
    sensitive: false,
    displayOrder: 6,
  },
  {
    id: sub(15, 7),
    slug: 'fodder-grazing-commons',
    parentId: pid(15),
    label: 'Fodder & Grazing Commons',
    icon: null,
    sensitive: false,
    displayOrder: 7,
  },
  {
    id: sub(15, 8),
    slug: 'agri-credit-insurance',
    parentId: pid(15),
    label: 'Agricultural Credit & Insurance',
    icon: null,
    sensitive: false,
    displayOrder: 8,
  },
];

// ---------------------------------------------------------------------------
// b. 7 new subs on existing top-levels — checked against problem-categories.ts
//    for near-duplicates at write time; none found, slugs kept as planned.
// ---------------------------------------------------------------------------
const SUBS_ON_EXISTING_PARENTS: CategorySeed[] = [
  {
    id: sub(4, 7),
    slug: 'forest-conservation',
    parentId: EXISTING_PARENT.wasteEnvironment,
    label: 'Forest Conservation',
    icon: null,
    sensitive: false,
    displayOrder: 7,
  },
  {
    id: sub(4, 8),
    slug: 'human-wildlife-conflict-mgmt',
    parentId: EXISTING_PARENT.wasteEnvironment,
    label: 'Human-Wildlife Conflict',
    icon: null,
    sensitive: false,
    displayOrder: 8,
  },
  {
    id: sub(4, 9),
    slug: 'tourist-season-waste',
    parentId: EXISTING_PARENT.wasteEnvironment,
    label: 'Tourist-Season Waste',
    icon: null,
    sensitive: false,
    displayOrder: 9,
  },
  {
    id: sub(9, 5),
    slug: 'tourism-livelihood',
    parentId: EXISTING_PARENT.livelihood,
    label: 'Tourism Livelihood',
    icon: null,
    sensitive: false,
    displayOrder: 5,
  },
  {
    id: sub(9, 6),
    slug: 'artisan-handicrafts',
    parentId: EXISTING_PARENT.livelihood,
    label: 'Artisan & Handicrafts',
    icon: null,
    sensitive: false,
    displayOrder: 6,
  },
  {
    id: sub(2, 5),
    slug: 'springs-traditional-sources',
    parentId: EXISTING_PARENT.waterSanitation,
    label: 'Springs & Traditional Sources',
    icon: null,
    sensitive: false,
    displayOrder: 5,
  },
  {
    id: sub(13, 5),
    slug: 'landslide-hill-safety',
    parentId: EXISTING_PARENT.disasterEmergency,
    label: 'Landslide & Hill Safety',
    icon: null,
    sensitive: false,
    displayOrder: 5,
  },
];

const ALL_CATEGORIES: CategorySeed[] = [
  AGRICULTURE_TOP,
  ...AGRICULTURE_SUBS,
  ...SUBS_ON_EXISTING_PARENTS,
];

// ---------------------------------------------------------------------------
// c. ~30 new tags across 5 groups
// ---------------------------------------------------------------------------
const TAGS: TagSeed[] = [
  // agriculture-rural
  {
    id: tid(64),
    canonicalTag: 'crop-failure',
    category: 'agriculture-rural',
    aliases: ['fasal kharab', 'harvest failure'],
    en: 'Crop Failure',
  },
  {
    id: tid(65),
    canonicalTag: 'irrigation-breakdown',
    category: 'agriculture-rural',
    aliases: ['canal broken', 'no irrigation water'],
    en: 'Irrigation Breakdown',
  },
  {
    id: tid(66),
    canonicalTag: 'mandi-access',
    category: 'agriculture-rural',
    aliases: ['market yard access', 'no mandi nearby'],
    en: 'Mandi Access',
  },
  {
    id: tid(67),
    canonicalTag: 'stray-cattle',
    category: 'agriculture-rural',
    aliases: ['stray cows', 'cattle menace farm'],
    en: 'Stray Cattle',
  },
  {
    id: tid(68),
    canonicalTag: 'fodder-shortage',
    category: 'agriculture-rural',
    aliases: ['no fodder', 'cattle feed scarcity'],
    en: 'Fodder Shortage',
  },
  {
    id: tid(69),
    canonicalTag: 'land-dispute',
    category: 'agriculture-rural',
    aliases: ['boundary dispute', 'zameen vivad'],
    en: 'Land Dispute',
  },
  {
    id: tid(70),
    canonicalTag: 'forest-rights-claim',
    category: 'agriculture-rural',
    aliases: ['FRA claim', 'forest patta pending'],
    en: 'Forest Rights Claim',
  },
  {
    id: tid(71),
    canonicalTag: 'human-wildlife-conflict',
    category: 'agriculture-rural',
    aliases: ['elephant crop raid', 'leopard sighting', 'monkey menace'],
    en: 'Human-Wildlife Conflict',
  },
  {
    id: tid(72),
    canonicalTag: 'spring-drying',
    category: 'agriculture-rural',
    aliases: ['naula drying', 'hill spring dry'],
    en: 'Spring Drying',
  },
  {
    id: tid(73),
    canonicalTag: 'monsoon-road-cutoff',
    category: 'agriculture-rural',
    aliases: ['road washed away', 'village cut off monsoon'],
    en: 'Monsoon Road Cutoff',
  },
  {
    id: tid(74),
    canonicalTag: 'mgnrega-payment-delay',
    category: 'agriculture-rural',
    aliases: ['NREGA wages pending', '100 days work payment'],
    en: 'MGNREGA Payment Delay',
  },
  {
    id: tid(75),
    canonicalTag: 'pds-ration-issues',
    category: 'agriculture-rural',
    aliases: ['fair price shop', 'ration dealer issue'],
    en: 'PDS Ration Issues',
  },

  // hill-tourism
  {
    id: tid(76),
    canonicalTag: 'landslide',
    category: 'hill-tourism',
    aliases: ['bhoo-skhalan', 'hillside collapse'],
    en: 'Landslide',
  },
  {
    id: tid(77),
    canonicalTag: 'forest-fire',
    category: 'hill-tourism',
    aliases: ['jungle fire', 'wildfire hill'],
    en: 'Forest Fire',
  },
  {
    id: tid(78),
    canonicalTag: 'tourist-waste',
    category: 'hill-tourism',
    aliases: ['trekker litter', 'tourist garbage'],
    en: 'Tourist Waste',
  },
  {
    id: tid(79),
    canonicalTag: 'parking-chaos-peak-season',
    category: 'hill-tourism',
    aliases: ['peak season parking', 'tourist traffic jam'],
    en: 'Parking Chaos (Peak Season)',
  },
  {
    id: tid(80),
    canonicalTag: 'homestay-regulation',
    category: 'hill-tourism',
    aliases: ['unregistered homestay', 'homestay license'],
    en: 'Homestay Regulation',
  },
  {
    id: tid(81),
    canonicalTag: 'trek-safety',
    category: 'hill-tourism',
    aliases: ['trekking accident', 'trail marking missing'],
    en: 'Trek Safety',
  },
  {
    id: tid(82),
    canonicalTag: 'water-shortage-tourist-season',
    category: 'hill-tourism',
    aliases: ['peak season water crisis'],
    en: 'Water Shortage (Tourist Season)',
  },
  {
    id: tid(83),
    canonicalTag: 'noise-pollution-tourism',
    category: 'hill-tourism',
    aliases: ['loud music tourist', 'party noise hill town'],
    en: 'Noise Pollution (Tourism)',
  },

  // coastal
  {
    id: tid(84),
    canonicalTag: 'beach-erosion',
    category: 'coastal',
    aliases: ['coastline erosion', 'sea eating beach'],
    en: 'Beach Erosion',
  },
  {
    id: tid(85),
    canonicalTag: 'fisher-livelihood',
    category: 'coastal',
    aliases: ['fishing community income', 'fisherfolk livelihood'],
    en: 'Fisher Livelihood',
  },
  {
    id: tid(86),
    canonicalTag: 'groundwater-salinity',
    category: 'coastal',
    aliases: ['saline water intrusion', 'salty borewell'],
    en: 'Groundwater Salinity',
  },

  // arid-salt
  {
    id: tid(87),
    canonicalTag: 'salt-worker-safety',
    category: 'arid-salt',
    aliases: ['agariya safety', 'salt pan worker'],
    en: 'Salt Worker Safety',
  },
  {
    id: tid(88),
    canonicalTag: 'brine-contamination',
    category: 'arid-salt',
    aliases: ['brine pollution', 'salt pan water quality'],
    en: 'Brine Contamination',
  },
  {
    id: tid(89),
    canonicalTag: 'drought-relief-delay',
    category: 'arid-salt',
    aliases: ['drought compensation pending', 'relief fund delay'],
    en: 'Drought Relief Delay',
  },

  // remote-connectivity
  {
    id: tid(90),
    canonicalTag: 'no-mobile-network',
    category: 'remote-connectivity',
    aliases: ['no signal', 'network dead zone'],
    en: 'No Mobile Network',
  },
  {
    id: tid(91),
    canonicalTag: 'erratic-power-rural',
    category: 'remote-connectivity',
    aliases: ['rural power cuts', 'unreliable electricity village'],
    en: 'Erratic Power (Rural)',
  },
  {
    id: tid(92),
    canonicalTag: 'healthcare-access-remote',
    category: 'remote-connectivity',
    aliases: ['no PHC nearby', 'remote healthcare gap'],
    en: 'Healthcare Access (Remote)',
  },
];

// Exported for chunk-3 cross-tests (pilot-geographies-v2 affinity slugs must
// exist somewhere in the catalog; this is the "somewhere new" half).
export const NEW_CATEGORY_SLUGS: string[] = ALL_CATEGORIES.map((c) => c.slug);
export const NEW_TAG_SLUGS: string[] = TAGS.map((t) => t.canonicalTag);

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL env var required');

  const sql = postgres(databaseUrl);
  let categoriesInserted = 0;
  let tagsInserted = 0;

  try {
    for (const cat of ALL_CATEGORIES) {
      const res = await sql`
        insert into public.categories (id, slug, parent_id, label, icon, sensitive, display_order)
        values (
          ${cat.id}, ${cat.slug}, ${cat.parentId}, ${cat.label},
          ${cat.icon}, ${cat.sensitive}, ${cat.displayOrder}
        )
        on conflict (slug) do nothing
      `;

      await sql`
        insert into public.categories_i18n (category_id, locale, label, source)
        values (${cat.id}, 'en', ${cat.label}, 'human')
        on conflict (category_id, locale) do nothing
      `;

      console.info(`[seed] category upserted: ${cat.slug}`);
      categoriesInserted += res.count;
    }

    for (const tag of TAGS) {
      const res = await sql`
        insert into public.tags (id, canonical_tag, aliases, category, status)
        values (
          ${tag.id}, ${tag.canonicalTag}, ${tag.aliases}, ${tag.category}, 'approved'
        )
        on conflict (canonical_tag) do nothing
      `;

      await sql`
        insert into public.tags_i18n (tag_id, locale, label, source)
        values (${tag.id}, 'en', ${tag.en}, 'human')
        on conflict (tag_id, locale) do nothing
      `;

      console.info(`[seed] tag upserted: ${tag.canonicalTag}`);
      tagsInserted += res.count;
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    const totalInserted = categoriesInserted + tagsInserted;

    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${totalInserted})
      on conflict (seed_name) do update set
        ran_at    = now(),
        ran_by    = excluded.ran_by,
        row_count = excluded.row_count
    `;

    const manifestDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '.executed');
    fs.mkdirSync(manifestDir, { recursive: true });

    const gitSha = execSync('git rev-parse HEAD', {
      cwd: process.cwd(),
      encoding: 'utf-8',
    }).trim();

    const env = process.env.SEED_LIVE === '1' ? 'live' : 'test';
    const manifestPath = path.join(manifestDir, `taxonomy-rural-expansion.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          categoriesInserted,
          categoriesTotal: ALL_CATEGORIES.length,
          tagsInserted,
          tagsTotal: TAGS.length,
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${categoriesInserted}/${ALL_CATEGORIES.length} categories, ${tagsInserted}/${TAGS.length} tags. Manifest: ${manifestPath}`,
    );
  } finally {
    await sql.end();
  }
}

// Only run when invoked directly (`tsx taxonomy-rural-expansion.ts`), not
// when imported by cross-tests for NEW_CATEGORY_SLUGS / NEW_TAG_SLUGS.
const isMainModule =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMainModule) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
