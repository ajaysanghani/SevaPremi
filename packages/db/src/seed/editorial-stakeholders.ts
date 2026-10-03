/**
 * Seed 15 editorial stakeholders + problem_stakeholder links.
 * Idempotent: upsert on slug. Marks all as verified (editorial service role).
 * Run with: SEED_LIVE=1 pnpm db:seed:stakeholders:live
 *           pnpm db:seed:stakeholders
 *
 * Requires SEED_EDITORIAL_AUTHOR_ID env var = UUID of the editorial profile.
 */

import postgres from 'postgres';

const EDITORIAL_AUTHOR_ID = process.env.SEED_EDITORIAL_AUTHOR_ID!;
if (!EDITORIAL_AUTHOR_ID) {
  throw new Error('SEED_EDITORIAL_AUTHOR_ID env var required');
}

const SEED_NAME = 'editorial-stakeholders-v1';

interface EditorialStakeholder {
  slug: string;
  name: string;
  role: string;
  jurisdiction_scope: string;
  state: string | null;
  district: string | null;
  website: string | null;
  description: string;
  // problems this stakeholder is owner/accountable for
  owns: string[];
  // problems this stakeholder has been notified about
  notified: string[];
}

const STAKEHOLDERS: EditorialStakeholder[] = [
  {
    slug: 'auroville-foundation',
    name: 'Auroville Foundation',
    role: 'govt_body',
    jurisdiction_scope: 'district',
    state: 'Tamil Nadu',
    district: 'Villupuram',
    website: 'https://auroville.org',
    description:
      'Statutory body under the Ministry of Education governing Auroville township and its infrastructure and environmental programmes.',
    owns: [
      'auroville-plastic-waste-beach',
      'auroville-solar-microgrid-permit-stall',
      'auroville-arikamedu-heritage-encroachment',
    ],
    notified: [],
  },
  {
    slug: 'tn-highways-department',
    name: 'Tamil Nadu Highways Department',
    role: 'govt_body',
    jurisdiction_scope: 'state',
    state: 'Tamil Nadu',
    district: null,
    website: 'https://www.highways.tn.gov.in',
    description:
      'State agency responsible for construction and maintenance of national and state highways, including the Girivalam road around Arunachala.',
    owns: ['tiru-girivalam-road-lighting'],
    notified: [],
  },
  {
    slug: 'hrce-board-tamil-nadu',
    name: 'HR&CE Board Tamil Nadu',
    role: 'govt_body',
    jurisdiction_scope: 'state',
    state: 'Tamil Nadu',
    district: null,
    website: 'https://www.tnhrce.gov.in',
    description:
      'Hinduism Religious & Charitable Endowments Board, Tamil Nadu — administers major Hindu temples including Arunachaleswarar, Tiruvannamalai.',
    owns: ['tiru-temple-queue-shade-heatwave'],
    notified: [],
  },
  {
    slug: 'himuda',
    name: 'HIMUDA',
    role: 'govt_body',
    jurisdiction_scope: 'state',
    state: 'Himachal Pradesh',
    district: null,
    website: 'https://himuda.com',
    description:
      'Himachal Pradesh Housing & Urban Development Authority — oversees urban infrastructure including sewage systems in McLeod Ganj.',
    owns: ['dharamshala-mcleodganj-sewage-overflow'],
    notified: [],
  },
  {
    slug: 'cgwb-himachal-pradesh',
    name: 'CGWB Himachal Pradesh',
    role: 'govt_body',
    jurisdiction_scope: 'state',
    state: 'Himachal Pradesh',
    district: null,
    website: 'https://cgwb.gov.in',
    description:
      'Central Ground Water Board regional unit for Himachal Pradesh — responsible for groundwater surveys, aquifer mapping, and borewell registration.',
    owns: ['bir-paragliding-valley-groundwater'],
    notified: [],
  },
  {
    slug: 'gmda-assam',
    name: 'Guwahati Metropolitan Development Authority',
    role: 'govt_body',
    jurisdiction_scope: 'district',
    state: 'Assam',
    district: 'Kamrup Metropolitan',
    website: 'https://gmda.assam.gov.in',
    description:
      'GMDA plans and manages urban development, flood mitigation, and infrastructure in the Guwahati metropolitan area.',
    owns: ['guwahati-plastic-brahmaputra-bank', 'guwahati-urban-flood-encroachment-wetlands'],
    notified: ['guwahati-kamakhya-plastic-offering'],
  },
  {
    slug: 'meghalaya-phe-department',
    name: 'Meghalaya PHE Department',
    role: 'govt_body',
    jurisdiction_scope: 'state',
    state: 'Meghalaya',
    district: null,
    website: 'https://phemeghalaya.gov.in',
    description:
      'Public Health Engineering Department of Meghalaya — responsible for rural and urban drinking water supply, including Cherrapunji pipeline.',
    owns: ['meghalaya-cherrapunji-water-paradox'],
    notified: [],
  },
  {
    slug: 'nagaland-environment-forest-dept',
    name: 'Nagaland Environment & Forest Department',
    role: 'govt_body',
    jurisdiction_scope: 'state',
    state: 'Nagaland',
    district: null,
    website: 'https://forest.nagaland.gov.in',
    description:
      'State nodal agency for environmental enforcement, including single-use plastic ban implementation and festival waste management.',
    owns: ['nagaland-kohima-plastic-ban-enforcement', 'nagaland-horn-bill-festival-waste'],
    notified: [],
  },
  {
    slug: 'bbmp',
    name: 'Bruhat Bengaluru Mahanagara Palike',
    role: 'govt_body',
    jurisdiction_scope: 'district',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    website: 'https://bbmp.gov.in',
    description:
      'Civic body responsible for infrastructure, streetlighting, roads, lakes, and solid waste management in Bengaluru.',
    owns: ['bengaluru-ward-13-streetlight-outage', 'bengaluru-ward-bellandur-foam'],
    notified: [],
  },
  {
    slug: 'kspcb',
    name: 'Karnataka State Pollution Control Board',
    role: 'govt_body',
    jurisdiction_scope: 'state',
    state: 'Karnataka',
    district: null,
    website: 'https://kspcb.karnataka.gov.in',
    description:
      'KSPCB regulates industrial pollution and monitors STP compliance, including the Bellandur Lake remediation orders under NGT.',
    owns: [],
    notified: ['bengaluru-ward-bellandur-foam', 'pune-ward-warje-air-quality'],
  },
  {
    slug: 'pune-municipal-corporation',
    name: 'Pune Municipal Corporation',
    role: 'govt_body',
    jurisdiction_scope: 'district',
    state: 'Maharashtra',
    district: 'Pune',
    website: 'https://pmc.gov.in',
    description:
      'PMC manages roads, stormwater drains, water supply, and air quality enforcement in the Pune municipal area.',
    owns: ['pune-ward-hadapsar-waterlogging-road', 'pune-ward-warje-air-quality'],
    notified: [],
  },
  {
    slug: 'mcgm',
    name: 'Municipal Corporation of Greater Mumbai',
    role: 'govt_body',
    jurisdiction_scope: 'district',
    state: 'Maharashtra',
    district: 'Mumbai City',
    website: 'https://mcgm.gov.in',
    description:
      'MCGM (BMC) manages water supply, stormwater drains, roads, and public health infrastructure across Mumbai.',
    owns: ['mumbai-ward-dharavi-water-pressure', 'mumbai-ward-mankhurd-flooding'],
    notified: [],
  },
  {
    slug: 'phed-rajasthan',
    name: 'PHED Rajasthan',
    role: 'govt_body',
    jurisdiction_scope: 'state',
    state: 'Rajasthan',
    district: null,
    website: 'https://phed.rajasthan.gov.in',
    description:
      'Public Health Engineering Department, Rajasthan — responsible for drinking water supply, including legacy pipe replacement in Jaipur Walled City.',
    owns: ['jaipur-walled-city-lead-pipes'],
    notified: [],
  },
  {
    slug: 'goonj',
    name: 'Goonj',
    role: 'ngo',
    jurisdiction_scope: 'national',
    state: null,
    district: null,
    website: 'https://goonj.org',
    description:
      'Delhi-based national NGO working on disaster relief, rural development, and urban-rural resource flow — active in Patdi Block and tribal districts.',
    owns: [],
    notified: ['patdi-block-open-defecation-school', 'patdi-block-anganwadi-hot-meals'],
  },
  {
    slug: 'mcleod-ganj-rwa',
    name: 'McLeod Ganj Residents Welfare Association',
    role: 'rwa',
    jurisdiction_scope: 'ward',
    state: 'Himachal Pradesh',
    district: 'Kangra',
    website: null,
    description:
      'RWA representing permanent residents of McLeod Ganj, advocating for sustainable infrastructure and responsible tourism management.',
    owns: [],
    notified: ['dharamshala-mcleodganj-sewage-overflow'],
  },
];

async function main() {
  const sql = postgres(process.env.DATABASE_URL!);

  try {
    const existing = await sql`
      select seed_name from seed_runs where seed_name = ${SEED_NAME}
    `;
    if (existing.length > 0) {
      console.info(`[seed] ${SEED_NAME} already ran — skipping.`);
      await sql.end();
      return;
    }

    let stakeholderCount = 0;
    let linkCount = 0;

    for (const s of STAKEHOLDERS) {
      const [row] = await sql`
        insert into stakeholders (
          slug, name, role, jurisdiction_scope,
          state, district, website, description,
          verified, verified_by, verified_at, created_by
        ) values (
          ${s.slug}, ${s.name}, ${s.role}, ${s.jurisdiction_scope},
          ${s.state}, ${s.district}, ${s.website}, ${s.description},
          true, ${EDITORIAL_AUTHOR_ID}, now(), ${EDITORIAL_AUTHOR_ID}
        )
        on conflict (slug) do update set
          name               = excluded.name,
          description        = excluded.description,
          website            = excluded.website,
          verified           = true,
          verified_by        = excluded.verified_by,
          verified_at        = coalesce(stakeholders.verified_at, excluded.verified_at)
        returning id
      `;
      const stakeholderId: string = row!.id;
      stakeholderCount++;
      console.info(`[seed] stakeholder upserted: ${s.slug}`);

      // Link as owner
      for (const problemSlug of s.owns) {
        const posts = await sql`
          select id from posts where slug = ${problemSlug} and type = 'problem'
        `;
        if (posts.length === 0) {
          console.warn(`[seed] post not found for slug: ${problemSlug} — skipping link`);
          continue;
        }
        const postId: string = posts[0]!.id;
        await sql`
          insert into problem_stakeholders (post_id, stakeholder_id, relevance, added_by)
          values (${postId}, ${stakeholderId}, 'owner', ${EDITORIAL_AUTHOR_ID})
          on conflict (post_id, stakeholder_id, relevance) do nothing
        `;
        linkCount++;
        console.info(`[seed]   → owner link: ${problemSlug}`);
      }

      // Link as notified
      for (const problemSlug of s.notified) {
        const posts = await sql`
          select id from posts where slug = ${problemSlug} and type = 'problem'
        `;
        if (posts.length === 0) {
          console.warn(`[seed] post not found for slug: ${problemSlug} — skipping link`);
          continue;
        }
        const postId: string = posts[0]!.id;
        await sql`
          insert into problem_stakeholders (post_id, stakeholder_id, relevance, added_by)
          values (${postId}, ${stakeholderId}, 'notified', ${EDITORIAL_AUTHOR_ID})
          on conflict (post_id, stakeholder_id, relevance) do nothing
        `;
        linkCount++;
        console.info(`[seed]   → notified link: ${problemSlug}`);
      }
    }

    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${stakeholderCount})
      on conflict (seed_name) do update set
        ran_at    = now(),
        ran_by    = excluded.ran_by,
        row_count = excluded.row_count
    `;

    console.info(
      `[seed] ${SEED_NAME} complete — ${stakeholderCount} stakeholders, ${linkCount} links.`,
    );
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
