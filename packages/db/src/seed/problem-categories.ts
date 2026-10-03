/**
 * Seed civic problem categories for SevaPremi.
 *
 * 14 top-level domains + ~55 sub-categories covering the full range of
 * Indian civic issues. English + Hindi i18n. Sensitive categories flagged.
 *
 * Idempotent: ON CONFLICT (slug) DO NOTHING.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:categories          (Test)
 *   pnpm --filter @sevapremi/db seed:categories:live     (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'problem-categories-v1';

interface Category {
  id: string;
  slug: string;
  parentId: string | null;
  label: string;
  icon: string | null;
  sensitive: boolean;
  displayOrder: number;
  hi: string;
}

// Deterministic UUID helpers — prefix 2000 = categories namespace.
// Top-level:  20000000-0000-0000-0000-0000000000PP
// Sub:        20000000-0000-0000-00PP-00000000000C
const pid = (p: number) => `20000000-0000-0000-0000-${String(p).padStart(12, '0')}`;
const sub = (p: number, c: number) =>
  `20000000-0000-0000-${String(p).padStart(4, '0')}-${String(c).padStart(12, '0')}`;

const TOP: Category[] = [
  {
    id: pid(1),
    slug: 'infrastructure',
    parentId: null,
    label: 'Infrastructure & Transport',
    icon: 'construction',
    sensitive: false,
    displayOrder: 10,
    hi: 'बुनियादी ढांचा और परिवहन',
  },
  {
    id: pid(2),
    slug: 'water-sanitation',
    parentId: null,
    label: 'Water & Sanitation',
    icon: 'droplets',
    sensitive: false,
    displayOrder: 20,
    hi: 'पानी और स्वच्छता',
  },
  {
    id: pid(3),
    slug: 'electricity-power',
    parentId: null,
    label: 'Electricity & Power',
    icon: 'zap',
    sensitive: false,
    displayOrder: 30,
    hi: 'बिजली और ऊर्जा',
  },
  {
    id: pid(4),
    slug: 'waste-environment',
    parentId: null,
    label: 'Waste & Environment',
    icon: 'leaf',
    sensitive: false,
    displayOrder: 40,
    hi: 'कचरा और पर्यावरण',
  },
  {
    id: pid(5),
    slug: 'health-safety',
    parentId: null,
    label: 'Health & Safety',
    icon: 'heart-pulse',
    sensitive: false,
    displayOrder: 50,
    hi: 'स्वास्थ्य और सुरक्षा',
  },
  {
    id: pid(6),
    slug: 'women-safety',
    parentId: null,
    label: "Women's Safety",
    icon: 'shield',
    sensitive: true,
    displayOrder: 60,
    hi: 'महिला सुरक्षा',
  },
  {
    id: pid(7),
    slug: 'child-welfare',
    parentId: null,
    label: 'Child Welfare',
    icon: 'baby',
    sensitive: true,
    displayOrder: 70,
    hi: 'बाल कल्याण',
  },
  {
    id: pid(8),
    slug: 'education',
    parentId: null,
    label: 'Education',
    icon: 'graduation-cap',
    sensitive: false,
    displayOrder: 80,
    hi: 'शिक्षा',
  },
  {
    id: pid(9),
    slug: 'livelihood',
    parentId: null,
    label: 'Livelihood & Economy',
    icon: 'sprout',
    sensitive: false,
    displayOrder: 90,
    hi: 'आजीविका और अर्थव्यवस्था',
  },
  {
    id: pid(10),
    slug: 'governance',
    parentId: null,
    label: 'Governance & Public Services',
    icon: 'landmark',
    sensitive: false,
    displayOrder: 100,
    hi: 'शासन और सार्वजनिक सेवाएं',
  },
  {
    id: pid(11),
    slug: 'social-justice',
    parentId: null,
    label: 'Social Justice',
    icon: 'scale',
    sensitive: true,
    displayOrder: 110,
    hi: 'सामाजिक न्याय',
  },
  {
    id: pid(12),
    slug: 'housing-land',
    parentId: null,
    label: 'Housing & Land',
    icon: 'home',
    sensitive: false,
    displayOrder: 120,
    hi: 'आवास और भूमि',
  },
  {
    id: pid(13),
    slug: 'disaster-emergency',
    parentId: null,
    label: 'Disaster & Emergency',
    icon: 'siren',
    sensitive: false,
    displayOrder: 130,
    hi: 'आपदा और आपातकाल',
  },
  {
    id: pid(14),
    slug: 'community',
    parentId: null,
    label: 'Community & Civic Life',
    icon: 'users',
    sensitive: false,
    displayOrder: 140,
    hi: 'सामुदायिक जीवन',
  },
];

const SUB: Category[] = [
  // 1 — Infrastructure
  {
    id: sub(1, 1),
    slug: 'roads-potholes',
    parentId: pid(1),
    label: 'Roads & Potholes',
    icon: null,
    sensitive: false,
    displayOrder: 1,
    hi: 'सड़क और गड्ढे',
  },
  {
    id: sub(1, 2),
    slug: 'footpaths-cycling',
    parentId: pid(1),
    label: 'Footpaths & Cycling',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'फुटपाथ और साइकिल मार्ग',
  },
  {
    id: sub(1, 3),
    slug: 'public-transport',
    parentId: pid(1),
    label: 'Public Transport',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'सार्वजनिक परिवहन',
  },
  {
    id: sub(1, 4),
    slug: 'bridges-structures',
    parentId: pid(1),
    label: 'Bridges & Structures',
    icon: null,
    sensitive: false,
    displayOrder: 4,
    hi: 'पुल और संरचनाएं',
  },
  {
    id: sub(1, 5),
    slug: 'parking-traffic',
    parentId: pid(1),
    label: 'Parking & Traffic',
    icon: null,
    sensitive: false,
    displayOrder: 5,
    hi: 'पार्किंग और ट्रैफिक',
  },

  // 2 — Water & Sanitation
  {
    id: sub(2, 1),
    slug: 'drinking-water',
    parentId: pid(2),
    label: 'Drinking Water',
    icon: null,
    sensitive: false,
    displayOrder: 1,
    hi: 'पेयजल',
  },
  {
    id: sub(2, 2),
    slug: 'drainage-waterlogging',
    parentId: pid(2),
    label: 'Drainage & Waterlogging',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'नाला और जलभराव',
  },
  {
    id: sub(2, 3),
    slug: 'sewage-toilets',
    parentId: pid(2),
    label: 'Sewage & Public Toilets',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'सीवेज और सार्वजनिक शौचालय',
  },
  {
    id: sub(2, 4),
    slug: 'river-lake-water',
    parentId: pid(2),
    label: 'Rivers & Lakes',
    icon: null,
    sensitive: false,
    displayOrder: 4,
    hi: 'नदी और झील',
  },

  // 3 — Electricity
  {
    id: sub(3, 1),
    slug: 'power-outages',
    parentId: pid(3),
    label: 'Power Outages',
    icon: null,
    sensitive: false,
    displayOrder: 1,
    hi: 'बिजली कटौती',
  },
  {
    id: sub(3, 2),
    slug: 'streetlights',
    parentId: pid(3),
    label: 'Streetlights',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'सड़क बत्ती',
  },
  {
    id: sub(3, 3),
    slug: 'transformer-cables',
    parentId: pid(3),
    label: 'Transformers & Cables',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'ट्रांसफार्मर और तार',
  },

  // 4 — Waste & Environment
  {
    id: sub(4, 1),
    slug: 'garbage-collection',
    parentId: pid(4),
    label: 'Garbage Collection',
    icon: null,
    sensitive: false,
    displayOrder: 1,
    hi: 'कचरा संग्रहण',
  },
  {
    id: sub(4, 2),
    slug: 'illegal-dumping',
    parentId: pid(4),
    label: 'Illegal Dumping',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'अवैध कचरा डंपिंग',
  },
  {
    id: sub(4, 3),
    slug: 'air-quality',
    parentId: pid(4),
    label: 'Air Quality & Pollution',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'वायु गुणवत्ता और प्रदूषण',
  },
  {
    id: sub(4, 4),
    slug: 'noise-pollution',
    parentId: pid(4),
    label: 'Noise Pollution',
    icon: null,
    sensitive: false,
    displayOrder: 4,
    hi: 'ध्वनि प्रदूषण',
  },
  {
    id: sub(4, 5),
    slug: 'parks-trees',
    parentId: pid(4),
    label: 'Parks & Trees',
    icon: null,
    sensitive: false,
    displayOrder: 5,
    hi: 'पार्क और पेड़',
  },
  {
    id: sub(4, 6),
    slug: 'stray-animals',
    parentId: pid(4),
    label: 'Stray Animals',
    icon: null,
    sensitive: false,
    displayOrder: 6,
    hi: 'आवारा जानवर',
  },

  // 5 — Health & Safety
  {
    id: sub(5, 1),
    slug: 'public-health',
    parentId: pid(5),
    label: 'Public Health',
    icon: null,
    sensitive: false,
    displayOrder: 1,
    hi: 'सार्वजनिक स्वास्थ्य',
  },
  {
    id: sub(5, 2),
    slug: 'hospital-access',
    parentId: pid(5),
    label: 'Hospital Access',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'अस्पताल सुविधा',
  },
  {
    id: sub(5, 3),
    slug: 'epidemic-disease',
    parentId: pid(5),
    label: 'Disease & Epidemic',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'बीमारी और महामारी',
  },
  {
    id: sub(5, 4),
    slug: 'road-safety',
    parentId: pid(5),
    label: 'Road Safety',
    icon: null,
    sensitive: false,
    displayOrder: 4,
    hi: 'सड़क सुरक्षा',
  },
  {
    id: sub(5, 5),
    slug: 'mental-health',
    parentId: pid(5),
    label: 'Mental Health',
    icon: null,
    sensitive: true,
    displayOrder: 5,
    hi: 'मानसिक स्वास्थ्य',
  },
  {
    id: sub(5, 6),
    slug: 'substance-abuse',
    parentId: pid(5),
    label: 'Substance Abuse',
    icon: null,
    sensitive: true,
    displayOrder: 6,
    hi: 'नशा और दुर्व्यवहार',
  },

  // 6 — Women's Safety
  {
    id: sub(6, 1),
    slug: 'street-harassment',
    parentId: pid(6),
    label: 'Street Harassment',
    icon: null,
    sensitive: true,
    displayOrder: 1,
    hi: 'सड़क पर उत्पीड़न',
  },
  {
    id: sub(6, 2),
    slug: 'safe-public-spaces',
    parentId: pid(6),
    label: 'Safe Public Spaces',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'सुरक्षित सार्वजनिक स्थान',
  },
  {
    id: sub(6, 3),
    slug: 'domestic-violence',
    parentId: pid(6),
    label: 'Domestic Violence',
    icon: null,
    sensitive: true,
    displayOrder: 3,
    hi: 'घरेलू हिंसा',
  },

  // 7 — Child Welfare
  {
    id: sub(7, 1),
    slug: 'child-labour',
    parentId: pid(7),
    label: 'Child Labour',
    icon: null,
    sensitive: true,
    displayOrder: 1,
    hi: 'बाल मजदूरी',
  },
  {
    id: sub(7, 2),
    slug: 'child-malnutrition',
    parentId: pid(7),
    label: 'Child Malnutrition',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'बच्चों में कुपोषण',
  },
  {
    id: sub(7, 3),
    slug: 'child-safety',
    parentId: pid(7),
    label: 'Child Safety',
    icon: null,
    sensitive: true,
    displayOrder: 3,
    hi: 'बाल सुरक्षा',
  },

  // 8 — Education
  {
    id: sub(8, 1),
    slug: 'school-infrastructure',
    parentId: pid(8),
    label: 'School Infrastructure',
    icon: null,
    sensitive: false,
    displayOrder: 1,
    hi: 'स्कूल की सुविधाएं',
  },
  {
    id: sub(8, 2),
    slug: 'teacher-shortage',
    parentId: pid(8),
    label: 'Teacher Shortage',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'शिक्षकों की कमी',
  },
  {
    id: sub(8, 3),
    slug: 'digital-access',
    parentId: pid(8),
    label: 'Digital Access',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'डिजिटल पहुंच',
  },
  {
    id: sub(8, 4),
    slug: 'scholarships-fees',
    parentId: pid(8),
    label: 'Scholarships & Fees',
    icon: null,
    sensitive: false,
    displayOrder: 4,
    hi: 'छात्रवृत्ति और शुल्क',
  },

  // 9 — Livelihood
  {
    id: sub(9, 1),
    slug: 'farmer-issues',
    parentId: pid(9),
    label: 'Farmer Issues',
    icon: null,
    sensitive: false,
    displayOrder: 1,
    hi: 'किसान समस्याएं',
  },
  {
    id: sub(9, 2),
    slug: 'unemployment',
    parentId: pid(9),
    label: 'Unemployment',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'बेरोजगारी',
  },
  {
    id: sub(9, 3),
    slug: 'msme-markets',
    parentId: pid(9),
    label: 'MSMEs & Markets',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'लघु उद्यम और बाजार',
  },
  {
    id: sub(9, 4),
    slug: 'labour-rights',
    parentId: pid(9),
    label: 'Labour Rights',
    icon: null,
    sensitive: false,
    displayOrder: 4,
    hi: 'श्रमिक अधिकार',
  },

  // 10 — Governance
  {
    id: sub(10, 1),
    slug: 'corruption-bribery',
    parentId: pid(10),
    label: 'Corruption & Bribery',
    icon: null,
    sensitive: true,
    displayOrder: 1,
    hi: 'भ्रष्टाचार और रिश्वत',
  },
  {
    id: sub(10, 2),
    slug: 'scheme-access',
    parentId: pid(10),
    label: 'Govt Scheme Access',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'सरकारी योजना पहुंच',
  },
  {
    id: sub(10, 3),
    slug: 'documentation',
    parentId: pid(10),
    label: 'Documentation & IDs',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'दस्तावेज और पहचान पत्र',
  },
  {
    id: sub(10, 4),
    slug: 'police-accountability',
    parentId: pid(10),
    label: 'Police Accountability',
    icon: null,
    sensitive: true,
    displayOrder: 4,
    hi: 'पुलिस जवाबदेही',
  },

  // 11 — Social Justice
  {
    id: sub(11, 1),
    slug: 'caste-discrimination',
    parentId: pid(11),
    label: 'Caste Discrimination',
    icon: null,
    sensitive: true,
    displayOrder: 1,
    hi: 'जातिगत भेदभाव',
  },
  {
    id: sub(11, 2),
    slug: 'gender-discrimination',
    parentId: pid(11),
    label: 'Gender Discrimination',
    icon: null,
    sensitive: true,
    displayOrder: 2,
    hi: 'लैंगिक भेदभाव',
  },
  {
    id: sub(11, 3),
    slug: 'disability-rights',
    parentId: pid(11),
    label: 'Disability Rights',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'दिव्यांग अधिकार',
  },
  {
    id: sub(11, 4),
    slug: 'minority-rights',
    parentId: pid(11),
    label: 'Minority Rights',
    icon: null,
    sensitive: true,
    displayOrder: 4,
    hi: 'अल्पसंख्यक अधिकार',
  },
  {
    id: sub(11, 5),
    slug: 'tribal-forest-rights',
    parentId: pid(11),
    label: 'Tribal & Forest Rights',
    icon: null,
    sensitive: false,
    displayOrder: 5,
    hi: 'आदिवासी और वन अधिकार',
  },

  // 12 — Housing & Land
  {
    id: sub(12, 1),
    slug: 'encroachment',
    parentId: pid(12),
    label: 'Encroachment',
    icon: null,
    sensitive: false,
    displayOrder: 1,
    hi: 'अतिक्रमण',
  },
  {
    id: sub(12, 2),
    slug: 'land-rights',
    parentId: pid(12),
    label: 'Land Rights',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'भूमि अधिकार',
  },
  {
    id: sub(12, 3),
    slug: 'slum-housing',
    parentId: pid(12),
    label: 'Slum Housing',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'झुग्गी आवास',
  },
  {
    id: sub(12, 4),
    slug: 'forced-eviction',
    parentId: pid(12),
    label: 'Forced Eviction',
    icon: null,
    sensitive: true,
    displayOrder: 4,
    hi: 'जबरन बेदखली',
  },

  // 13 — Disaster & Emergency
  {
    id: sub(13, 1),
    slug: 'flood-damage',
    parentId: pid(13),
    label: 'Flood Damage',
    icon: null,
    sensitive: false,
    displayOrder: 1,
    hi: 'बाढ़ से नुकसान',
  },
  {
    id: sub(13, 2),
    slug: 'drought',
    parentId: pid(13),
    label: 'Drought',
    icon: null,
    sensitive: false,
    displayOrder: 2,
    hi: 'सूखा',
  },
  {
    id: sub(13, 3),
    slug: 'structural-collapse',
    parentId: pid(13),
    label: 'Structural Collapse Risk',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'संरचना ढहने का खतरा',
  },
  {
    id: sub(13, 4),
    slug: 'relief-rehabilitation',
    parentId: pid(13),
    label: 'Relief & Rehabilitation',
    icon: null,
    sensitive: false,
    displayOrder: 4,
    hi: 'राहत और पुनर्वास',
  },

  // 14 — Community
  {
    id: sub(14, 1),
    slug: 'cultural-heritage',
    parentId: pid(14),
    label: 'Cultural Heritage',
    icon: null,
    sensitive: false,
    displayOrder: 1,
    hi: 'सांस्कृतिक विरासत',
  },
  {
    id: sub(14, 2),
    slug: 'communal-harmony',
    parentId: pid(14),
    label: 'Communal Harmony',
    icon: null,
    sensitive: true,
    displayOrder: 2,
    hi: 'सांप्रदायिक सौहार्द',
  },
  {
    id: sub(14, 3),
    slug: 'migration-displacement',
    parentId: pid(14),
    label: 'Migration & Displacement',
    icon: null,
    sensitive: false,
    displayOrder: 3,
    hi: 'प्रवास और विस्थापन',
  },
];

const ALL = [...TOP, ...SUB];

// Exported so other seeds' cross-tests (e.g. taxonomy-rural-expansion.ts /
// pilot-geographies-v2.ts affinity checks) can verify against the existing
// catalog without a DB round-trip.
export const EXISTING_CATEGORY_SLUGS: string[] = ALL.map((c) => c.slug);

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL env var required');

  const sql = postgres(databaseUrl);
  let inserted = 0;

  try {
    for (const cat of ALL) {
      await sql`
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

      await sql`
        insert into public.categories_i18n (category_id, locale, label, source)
        values (${cat.id}, 'hi', ${cat.hi}, 'human')
        on conflict (category_id, locale) do nothing
      `;

      if (cat.sensitive) {
        await sql`
          insert into public.category_meta (category_id, sensitive)
          values (${cat.id}, true)
          on conflict (category_id) do nothing
        `;
      }

      console.info(`[seed] category upserted: ${cat.slug}`);
      inserted++;
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';

    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${inserted})
      on conflict (seed_name) do update set
        ran_at   = now(),
        ran_by   = excluded.ran_by,
        row_count = excluded.row_count
    `;

    const manifestDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '.executed');
    fs.mkdirSync(manifestDir, { recursive: true });

    const gitSha = execSync('git rev-parse HEAD', {
      cwd: process.cwd(),
      encoding: 'utf-8',
    }).trim();

    const env = process.env.SEED_LIVE === '1' ? 'live' : 'test';
    const manifestPath = path.join(manifestDir, `problem-categories.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          rowCount: inserted,
          total: ALL.length,
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${inserted}/${ALL.length} categories. Manifest: ${manifestPath}`,
    );
  } finally {
    await sql.end();
  }
}

// Only run when invoked directly (`tsx problem-categories.ts`), not when
// imported for EXISTING_CATEGORY_SLUGS.
const isMainModule =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMainModule) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
