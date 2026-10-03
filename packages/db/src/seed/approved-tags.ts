/**
 * Seed approved civic tags for SevaPremi.
 *
 * ~61 pre-approved tags covering the full range of Indian civic issues.
 * Tags are the granular, cross-cutting layer beneath categories.
 * English + Hindi i18n labels.
 *
 * Idempotent: ON CONFLICT (canonical_tag) DO NOTHING.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:approved-tags          (Test)
 *   pnpm --filter @sevapremi/db seed:approved-tags:live     (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'approved-tags-v1';

interface TagSeed {
  id: string;
  canonicalTag: string;
  aliases: string[];
  category: string;
  en: string;
  hi: string;
}

// Deterministic UUID prefix 3000 = tags namespace.
const tid = (n: number) => `30000000-0000-0000-0000-${String(n).padStart(12, '0')}`;

const TAGS: TagSeed[] = [
  // Infrastructure
  {
    id: tid(1),
    canonicalTag: 'potholes',
    category: 'infrastructure',
    aliases: ['pothole', 'road damage', 'road crater'],
    en: 'Potholes',
    hi: 'सड़क के गड्ढे',
  },
  {
    id: tid(2),
    canonicalTag: 'waterlogging',
    category: 'infrastructure',
    aliases: ['flooding road', 'stagnant water on road'],
    en: 'Waterlogging',
    hi: 'जलभराव',
  },
  {
    id: tid(3),
    canonicalTag: 'broken-footpath',
    category: 'infrastructure',
    aliases: ['footpath damage', 'pavement broken'],
    en: 'Broken Footpath',
    hi: 'टूटा फुटपाथ',
  },
  {
    id: tid(4),
    canonicalTag: 'bus-service-poor',
    category: 'infrastructure',
    aliases: ['bus frequency', 'no bus', 'public transport gap'],
    en: 'Poor Bus Service',
    hi: 'बस सेवा खराब',
  },
  {
    id: tid(5),
    canonicalTag: 'traffic-chaos',
    category: 'infrastructure',
    aliases: ['traffic jam', 'no traffic signal'],
    en: 'Traffic Chaos',
    hi: 'ट्रैफिक अव्यवस्था',
  },
  {
    id: tid(6),
    canonicalTag: 'bridge-unsafe',
    category: 'infrastructure',
    aliases: ['bridge damage', 'unsafe bridge structure'],
    en: 'Unsafe Bridge',
    hi: 'असुरक्षित पुल',
  },
  {
    id: tid(7),
    canonicalTag: 'dark-roads',
    category: 'infrastructure',
    aliases: ['no streetlight', 'unlit road', 'dark street'],
    en: 'Dark Roads',
    hi: 'अंधेरी सड़क',
  },

  // Water & Sanitation
  {
    id: tid(8),
    canonicalTag: 'no-drinking-water',
    category: 'water-sanitation',
    aliases: ['water supply cut', 'no tap water'],
    en: 'No Drinking Water',
    hi: 'पीने का पानी नहीं',
  },
  {
    id: tid(9),
    canonicalTag: 'contaminated-water',
    category: 'water-sanitation',
    aliases: ['dirty water', 'polluted water supply'],
    en: 'Contaminated Water',
    hi: 'दूषित पानी',
  },
  {
    id: tid(10),
    canonicalTag: 'open-drain',
    category: 'water-sanitation',
    aliases: ['open nala', 'uncovered drain', 'gutter open'],
    en: 'Open Drain',
    hi: 'खुला नाला',
  },
  {
    id: tid(11),
    canonicalTag: 'sewage-overflow',
    category: 'water-sanitation',
    aliases: ['sewage blocked', 'drain overflow', 'nala jam'],
    en: 'Sewage Overflow',
    hi: 'सीवेज ओवरफ्लो',
  },
  {
    id: tid(12),
    canonicalTag: 'no-public-toilet',
    category: 'water-sanitation',
    aliases: ['no toilet', 'open defecation area'],
    en: 'No Public Toilet',
    hi: 'सार्वजनिक शौचालय नहीं',
  },
  {
    id: tid(13),
    canonicalTag: 'manual-scavenging',
    category: 'water-sanitation',
    aliases: ['safai karamchari', 'manual cleaning sewage'],
    en: 'Manual Scavenging',
    hi: 'मैला ढोना',
  },

  // Electricity
  {
    id: tid(14),
    canonicalTag: 'power-outage',
    category: 'electricity-power',
    aliases: ['load shedding', 'no electricity', 'power cut'],
    en: 'Power Outage',
    hi: 'बिजली कटौती',
  },
  {
    id: tid(15),
    canonicalTag: 'streetlight-broken',
    category: 'electricity-power',
    aliases: ['dark street', 'light not working'],
    en: 'Broken Streetlight',
    hi: 'टूटी सड़क बत्ती',
  },
  {
    id: tid(16),
    canonicalTag: 'meter-tampering',
    category: 'electricity-power',
    aliases: ['electricity theft', 'illegal connection meter'],
    en: 'Meter Tampering',
    hi: 'मीटर से छेड़छाड़',
  },

  // Waste & Environment
  {
    id: tid(17),
    canonicalTag: 'garbage-not-collected',
    category: 'waste-environment',
    aliases: ['waste not picked', 'no garbage van'],
    en: 'Garbage Not Collected',
    hi: 'कचरा नहीं उठाया',
  },
  {
    id: tid(18),
    canonicalTag: 'illegal-dumping',
    category: 'waste-environment',
    aliases: ['open dumping', 'waste pile on road'],
    en: 'Illegal Dumping',
    hi: 'अवैध कचरा फेंकना',
  },
  {
    id: tid(19),
    canonicalTag: 'open-burning',
    category: 'waste-environment',
    aliases: ['burning waste', 'fire dump'],
    en: 'Open Burning of Waste',
    hi: 'कचरा जलाना',
  },
  {
    id: tid(20),
    canonicalTag: 'air-pollution',
    category: 'waste-environment',
    aliases: ['smog', 'industrial smoke', 'air quality bad'],
    en: 'Air Pollution',
    hi: 'वायु प्रदूषण',
  },
  {
    id: tid(21),
    canonicalTag: 'noise-pollution',
    category: 'waste-environment',
    aliases: ['loudspeaker nuisance', 'construction noise'],
    en: 'Noise Pollution',
    hi: 'ध्वनि प्रदूषण',
  },
  {
    id: tid(22),
    canonicalTag: 'water-body-polluted',
    category: 'waste-environment',
    aliases: ['river pollution', 'lake dirty', 'pond contaminated'],
    en: 'Polluted Water Body',
    hi: 'जल निकाय प्रदूषण',
  },
  {
    id: tid(23),
    canonicalTag: 'tree-felling',
    category: 'waste-environment',
    aliases: ['illegal tree cutting', 'deforestation'],
    en: 'Illegal Tree Felling',
    hi: 'अवैध पेड़ कटाई',
  },
  {
    id: tid(24),
    canonicalTag: 'stray-dogs',
    category: 'waste-environment',
    aliases: ['stray animals', 'dog menace', 'cattle on road'],
    en: 'Stray Animals',
    hi: 'आवारा जानवर',
  },
  {
    id: tid(25),
    canonicalTag: 'park-neglected',
    category: 'waste-environment',
    aliases: ['garden neglected', 'park damaged'],
    en: 'Neglected Park',
    hi: 'उपेक्षित पार्क',
  },

  // Health & Safety
  {
    id: tid(26),
    canonicalTag: 'hospital-overcrowded',
    category: 'health-safety',
    aliases: ['hospital full', 'no beds', 'staff shortage'],
    en: 'Overcrowded Hospital',
    hi: 'अस्पताल में अत्यधिक भीड़',
  },
  {
    id: tid(27),
    canonicalTag: 'medicine-shortage',
    category: 'health-safety',
    aliases: ['no medicine', 'pharmacy empty'],
    en: 'Medicine Shortage',
    hi: 'दवाओं की कमी',
  },
  {
    id: tid(28),
    canonicalTag: 'malaria-dengue',
    category: 'health-safety',
    aliases: ['mosquito breeding', 'vector disease outbreak'],
    en: 'Malaria / Dengue',
    hi: 'मलेरिया / डेंगू',
  },
  {
    id: tid(29),
    canonicalTag: 'food-adulteration',
    category: 'health-safety',
    aliases: ['contaminated food', 'food quality issue'],
    en: 'Food Adulteration',
    hi: 'खाद्य मिलावट',
  },
  {
    id: tid(30),
    canonicalTag: 'drug-abuse',
    category: 'health-safety',
    aliases: ['substance abuse', 'drugs in area'],
    en: 'Drug / Substance Abuse',
    hi: 'नशे का दुरुपयोग',
  },
  {
    id: tid(31),
    canonicalTag: 'mental-health-crisis',
    category: 'health-safety',
    aliases: ['mental health', 'depression', 'suicide risk'],
    en: 'Mental Health Crisis',
    hi: 'मानसिक स्वास्थ्य संकट',
  },

  // Women's Safety
  {
    id: tid(32),
    canonicalTag: 'street-harassment',
    category: 'women-safety',
    aliases: ['eve teasing', 'stalking', 'molestation'],
    en: 'Street Harassment',
    hi: 'छेड़छाड़',
  },
  {
    id: tid(33),
    canonicalTag: 'unsafe-public-space',
    category: 'women-safety',
    aliases: ['unsafe for women', 'unsafe transport women'],
    en: 'Unsafe Public Space',
    hi: 'असुरक्षित सार्वजनिक स्थान',
  },
  {
    id: tid(34),
    canonicalTag: 'domestic-violence',
    category: 'women-safety',
    aliases: ['domestic abuse', 'family violence', 'GBV'],
    en: 'Domestic Violence',
    hi: 'घरेलू हिंसा',
  },

  // Child Welfare
  {
    id: tid(35),
    canonicalTag: 'child-labour',
    category: 'child-welfare',
    aliases: ['child work', 'child exploitation', 'underage work'],
    en: 'Child Labour',
    hi: 'बाल मजदूरी',
  },
  {
    id: tid(36),
    canonicalTag: 'child-malnutrition',
    category: 'child-welfare',
    aliases: ['malnutrition', 'anganwadi failure', 'stunting'],
    en: 'Child Malnutrition',
    hi: 'बच्चों में कुपोषण',
  },
  {
    id: tid(37),
    canonicalTag: 'school-dropout',
    category: 'child-welfare',
    aliases: ['children not in school', 'drop out rate'],
    en: 'School Dropout',
    hi: 'स्कूल छोड़ना',
  },

  // Education
  {
    id: tid(38),
    canonicalTag: 'no-teacher',
    category: 'education',
    aliases: ['teacher vacancy', 'ghost teacher', 'no faculty'],
    en: 'Teacher Shortage',
    hi: 'शिक्षकों की कमी',
  },
  {
    id: tid(39),
    canonicalTag: 'school-building-unsafe',
    category: 'education',
    aliases: ['school structure unsafe', 'broken classroom'],
    en: 'Unsafe School Building',
    hi: 'असुरक्षित स्कूल भवन',
  },
  {
    id: tid(40),
    canonicalTag: 'mid-day-meal-issue',
    category: 'education',
    aliases: ['mid day meal', 'MDM', 'school lunch problem'],
    en: 'Mid-Day Meal Issue',
    hi: 'मध्यान्ह भोजन समस्या',
  },
  {
    id: tid(41),
    canonicalTag: 'no-digital-access',
    category: 'education',
    aliases: ['no internet', 'digital divide', 'no computer'],
    en: 'No Digital Access',
    hi: 'डिजिटल पहुंच नहीं',
  },

  // Livelihood
  {
    id: tid(42),
    canonicalTag: 'crop-damage',
    category: 'livelihood',
    aliases: ['farm damage', 'agricultural loss', 'fasal barbad'],
    en: 'Crop Damage',
    hi: 'फसल नुकसान',
  },
  {
    id: tid(43),
    canonicalTag: 'msp-not-paid',
    category: 'livelihood',
    aliases: ['minimum support price', 'farmer payment delay'],
    en: 'MSP Not Paid',
    hi: 'न्यूनतम समर्थन मूल्य नहीं मिला',
  },
  {
    id: tid(44),
    canonicalTag: 'msme-closure',
    category: 'livelihood',
    aliases: ['small business closed', 'business difficulty'],
    en: 'MSME Closure',
    hi: 'लघु उद्यम बंद',
  },
  {
    id: tid(45),
    canonicalTag: 'wage-theft',
    category: 'livelihood',
    aliases: ['salary not paid', 'minimum wage violation'],
    en: 'Wage Theft',
    hi: 'वेतन नहीं मिला',
  },
  {
    id: tid(46),
    canonicalTag: 'unemployment',
    category: 'livelihood',
    aliases: ['no jobs', 'job loss', 'berojgari'],
    en: 'Unemployment',
    hi: 'बेरोजगारी',
  },

  // Governance
  {
    id: tid(47),
    canonicalTag: 'bribe-demanded',
    category: 'governance',
    aliases: ['corruption', 'bribery', 'government bribe'],
    en: 'Bribe Demanded',
    hi: 'रिश्वत की मांग',
  },
  {
    id: tid(48),
    canonicalTag: 'scheme-not-reaching',
    category: 'governance',
    aliases: ['benefit not received', 'welfare scheme inaccessible'],
    en: 'Scheme Not Reaching',
    hi: 'योजना का लाभ नहीं मिला',
  },
  {
    id: tid(49),
    canonicalTag: 'document-delay',
    category: 'governance',
    aliases: ['aadhaar issue', 'certificate delay', 'document problem'],
    en: 'Document Delay',
    hi: 'दस्तावेज में देरी',
  },
  {
    id: tid(50),
    canonicalTag: 'ration-issue',
    category: 'governance',
    aliases: ['ration card', 'PDS problem', 'ration shop'],
    en: 'Ration Issue',
    hi: 'राशन की समस्या',
  },
  {
    id: tid(51),
    canonicalTag: 'police-inaction',
    category: 'governance',
    aliases: ['police not responding', 'FIR not filed'],
    en: 'Police Inaction',
    hi: 'पुलिस की निष्क्रियता',
  },
  {
    id: tid(52),
    canonicalTag: 'pension-not-received',
    category: 'governance',
    aliases: ['pension delay', 'old age pension', 'widow pension'],
    en: 'Pension Not Received',
    hi: 'पेंशन नहीं मिली',
  },

  // Social Justice
  {
    id: tid(53),
    canonicalTag: 'caste-discrimination',
    category: 'social-justice',
    aliases: ['untouchability', 'dalit atrocity', 'jati bhed'],
    en: 'Caste Discrimination',
    hi: 'जातिगत भेदभाव',
  },
  {
    id: tid(54),
    canonicalTag: 'gender-discrimination',
    category: 'social-justice',
    aliases: ['gender bias', 'sex discrimination'],
    en: 'Gender Discrimination',
    hi: 'लैंगिक भेदभाव',
  },
  {
    id: tid(55),
    canonicalTag: 'disability-barrier',
    category: 'social-justice',
    aliases: ['no ramp', 'wheelchair inaccessible', 'divyang'],
    en: 'Disability Barrier',
    hi: 'दिव्यांग बाधा',
  },
  {
    id: tid(56),
    canonicalTag: 'minority-harassment',
    category: 'social-justice',
    aliases: ['religious harassment', 'minority rights violation'],
    en: 'Minority Harassment',
    hi: 'अल्पसंख्यक उत्पीड़न',
  },
  {
    id: tid(57),
    canonicalTag: 'tribal-land-encroachment',
    category: 'social-justice',
    aliases: ['forest rights', 'adivasi land grab', 'tribal displacement'],
    en: 'Tribal Land Encroachment',
    hi: 'आदिवासी भूमि अतिक्रमण',
  },

  // Housing & Land
  {
    id: tid(58),
    canonicalTag: 'forced-eviction',
    category: 'housing-land',
    aliases: ['illegal eviction', 'demolition drive', 'slum clearance'],
    en: 'Forced Eviction',
    hi: 'जबरन बेदखली',
  },
  {
    id: tid(59),
    canonicalTag: 'encroachment',
    category: 'housing-land',
    aliases: ['land grab', 'illegal construction', 'kabza'],
    en: 'Encroachment',
    hi: 'अतिक्रमण',
  },
  {
    id: tid(60),
    canonicalTag: 'no-affordable-housing',
    category: 'housing-land',
    aliases: ['housing shortage', 'house unaffordable'],
    en: 'No Affordable Housing',
    hi: 'सस्ते मकान नहीं',
  },

  // Disaster & Emergency
  {
    id: tid(61),
    canonicalTag: 'flood-damage',
    category: 'disaster-emergency',
    aliases: ['flood', 'inundation', 'flood relief'],
    en: 'Flood Damage',
    hi: 'बाढ़ से नुकसान',
  },
  {
    id: tid(62),
    canonicalTag: 'drought',
    category: 'disaster-emergency',
    aliases: ['water scarcity', 'crop failure drought'],
    en: 'Drought',
    hi: 'सूखा',
  },
  {
    id: tid(63),
    canonicalTag: 'building-collapse-risk',
    category: 'disaster-emergency',
    aliases: ['dangerous building', 'structural collapse risk'],
    en: 'Building Collapse Risk',
    hi: 'इमारत गिरने का खतरा',
  },
];

// Exported so other seeds' cross-tests (e.g. taxonomy-rural-expansion.ts /
// pilot-geographies-v2.ts affinity checks) can verify against the existing
// catalog without a DB round-trip.
export const EXISTING_TAG_SLUGS: string[] = TAGS.map((t) => t.canonicalTag);

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL env var required');

  const sql = postgres(databaseUrl);
  let inserted = 0;

  try {
    for (const tag of TAGS) {
      await sql`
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

      await sql`
        insert into public.tags_i18n (tag_id, locale, label, source)
        values (${tag.id}, 'hi', ${tag.hi}, 'human')
        on conflict (tag_id, locale) do nothing
      `;

      console.info(`[seed] tag upserted: ${tag.canonicalTag}`);
      inserted++;
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';

    await sql`
      insert into public.seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${inserted})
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
    const manifestPath = path.join(manifestDir, `approved-tags.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          rowCount: inserted,
          total: TAGS.length,
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${inserted}/${TAGS.length} tags. Manifest: ${manifestPath}`,
    );
  } finally {
    await sql.end();
  }
}

// Only run when invoked directly (`tsx approved-tags.ts`), not when imported
// for EXISTING_TAG_SLUGS.
const isMainModule =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMainModule) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
