/**
 * Seed 5 success stories + 3 failure stories from the SevaPremi Editorial Team.
 *
 * All stories are authored by the canonical editorial identity
 * (UUID e0000000-...-0001), set to is_final=true and publicly visible so the
 * home-page carousels have real content from day one.
 *
 * Failure stories are deliberately included — honest accounts of what didn't
 * work are as valuable as successes for the next community team.
 *
 * Idempotent: every INSERT uses ON CONFLICT to refresh content but never
 * duplicate. Deterministic UUIDs let future seeds cross-reference these rows.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:editorial-stories          (Test)
 *   pnpm --filter @sevapremi/db seed:editorial-stories:live     (Live)
 *
 * Schema source of truth:
 * - supabase/migrations/20260523000005_v2_c4_content.sql  (content + content_i18n + story_details)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'editorial-stories-v1';

const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

// Deterministic UUIDs — stable across re-runs.
const SUCCESS_IDS = {
  aurovilleBeach: 'e1500000-0000-0000-0000-000000000001',
  birGroundwater: 'e1500000-0000-0000-0000-000000000002',
  guwahatiBrahmaputra: 'e1500000-0000-0000-0000-000000000003',
  patdiOdf: 'e1500000-0000-0000-0000-000000000004',
  mumbaiFootpath: 'e1500000-0000-0000-0000-000000000005',
} as const;

const FAILURE_IDS = {
  dharamshalaCompost: 'e1600000-0000-0000-0000-000000000001',
  nagalandStrayDogs: 'e1600000-0000-0000-0000-000000000002',
  bengaluruPothole: 'e1600000-0000-0000-0000-000000000003',
} as const;

interface StorySeed {
  id: string;
  slug: string;
  kind: 'success' | 'failure';
  locality_id: string;
  title_en: string;
  body_en: string;
  metrics: Record<string, string | number | boolean | null>;
  captured_at: string;
}

const STORIES: StorySeed[] = [
  // =========================================================================
  // SUCCESS STORIES (5)
  // =========================================================================
  {
    id: SUCCESS_IDS.aurovilleBeach,
    slug: 'auroville-beach-plastic-free-8-weekends',
    kind: 'success',
    locality_id: '10000000-0000-0000-0000-000000000001', // Auroville
    title_en: 'Eight weekends without plastic on the Auroville beach approach road',
    body_en: `For two years the Auroville beach approach road was a litter corridor every weekend — single-use bottles, chip packets, and polystyrene cups left by day-trippers. Weekly volunteer pickups kept up with the volume but never got ahead of it.

The turn came when a small group of residents stopped cleaning and started asking why. Three root causes emerged from a single afternoon of observation: no waste bins within 500 m of the parking area, no signage in Tamil or Hindi, and tourist vans dropping groups at a spot with no visible civic infrastructure.

Within a month the group had installed 10 colour-coded bins (dry / wet / reject) with Tamil, Hindi, and English labels, sourced through a small crowd-fund of ₹28 000 from Auroville residents. A local school painted the bins during an art week. The van-aggregator app Ola was contacted and agreed to push a one-time in-app nudge to drivers picking up from the Auroville circuit.

By the second month the volunteer crew was doing half the cleanup work. By month three, eight consecutive weekends passed without a single bin overflowing or visible road litter at end of day. The ATDC (Auroville Town Development Council) has since taken over bin maintenance.

**What worked:** Hardware first (bins before awareness). Local language labels. Involving the waste source (transport operators) not just the waste site.`,
    metrics: {
      bins_installed: 10,
      crowd_fund_inr: 28000,
      volunteers_active: 45,
      clean_weekends_consecutive: 8,
      months_to_outcome: 3,
    },
    captured_at: '2026-04-15T00:00:00+05:30',
  },
  {
    id: SUCCESS_IDS.birGroundwater,
    slug: 'bir-homestay-groundwater-charter',
    kind: 'success',
    locality_id: '10000000-0000-0000-0000-000000000004', // Bir
    title_en: 'Bir homestay owners signed a groundwater charter — and enforced it',
    body_en: `Bir's paragliding boom brought 44 new homestays in five years. Locals with borewells dug at 30 feet in 2018 were hitting dry soil at 90 feet by 2025. An informal community meeting called by a longtime resident drew 19 homestay owners and surfaced the same worry from every corner of the room.

A working group of 12 formed within the week. They contacted the Central Ground Water Board regional office in Shimla, who agreed to a free one-day assessment if the community could provide a facilitator and transport. The assessment was done in March and confirmed a 40% decline in the shallow aquifer since 2019.

The group drafted a Bir Groundwater Charter: no new borewells below 60 feet without community consent, a water-recycling commitment for laundry water, and a shared greywater pit construction timeline of six months. All 12 signed. Three additional homestay owners joined after seeing the charter circulated on the Bir Paragliding WhatsApp group.

Six months in, the CGWB monitoring borewell at the community site showed the aquifer stabilising at a depth 8% shallower than the previous year — the first year-on-year improvement since 2020. The charter is now being cited by the HP Jal Shakti Vibhag as a model for other tourism valleys.

**What worked:** External validation first (CGWB data), then peer accountability. Charter language was practical and self-enforcing — no fines, just public commitment.`,
    metrics: {
      homestay_owners_signed: 15,
      cgwb_assessment: true,
      aquifer_depth_improvement_pct: 8,
      greywater_pits_constructed: 9,
      months_to_charter: 2,
    },
    captured_at: '2026-03-10T00:00:00+05:30',
  },
  {
    id: SUCCESS_IDS.guwahatiBrahmaputra,
    slug: 'guwahati-brahmaputra-bank-cleanup-4-tonnes',
    kind: 'success',
    locality_id: '10000000-0000-0000-0000-000000000005', // Guwahati
    title_en:
      '4 tonnes off the Brahmaputra bank in one season — with GMC as a partner, not a blocker',
    body_en: `The Brahmaputra river bank near the Fancy Bazar ghat had accumulated years of construction debris, single-use plastic, and festival offerings. Several independent NGOs had attempted cleanups and hit the same wall: GMC (Guwahati Municipal Corporation) trucks would not pick up the collected waste because it wasn't on their scheduled route.

The breakthrough came from a different entry point. Instead of filing applications, a small group attended the ward-level public hearing scheduled under the Swachh Bharat Mission review. They came with photographs, a GPS-tagged waste map, and a one-page proposal. The ward councillor, under public view, committed to two truck deployments.

Three community cleanup drives followed in November–January — each announced on the RWA WhatsApp group, Facebook, and through the local fish-market vendors who used the ghat daily. Attendance grew from 60 in the first drive to 210 in the third. Total waste removed: 4.1 tonnes across three weekends, with GMC trucks arriving within two hours of the collection staging.

The ghat now has permanent waste collection every Tuesday as part of GMC's Swachh Bharat route — an addition the ward councillor formally requested after the campaign.

**What worked:** Using a public accountability forum (Swachh Bharat hearing) rather than closed-door requests. Bringing data (GPS map + photos), not just appeals. Mobilising daily users (fish vendors) as champions.`,
    metrics: {
      cleanup_drives: 3,
      peak_volunteers: 210,
      waste_removed_tonnes: 4.1,
      gmc_truck_deployments: 6,
      permanent_route_added: true,
    },
    captured_at: '2026-02-20T00:00:00+05:30',
  },
  {
    id: SUCCESS_IDS.patdiOdf,
    slug: 'patdi-block-odf-last-mile-50-households',
    kind: 'success',
    locality_id: '10000000-0000-0000-0000-000000000008', // Patdi Block
    title_en:
      "Patdi Block's last 50 households — how ASHA workers and SHG women got an ODF certificate",
    body_en: `Patdi block in Surendranagar district, Gujarat, had been on the edge of ODF (open defecation free) status for eighteen months. 50 households remained without functional toilets — either construction had stalled or the family still preferred open defecation. The block development office had run awareness campaigns twice without impact.

The shift came when ASHA workers were given a different brief: not to convince, but to listen. Over two weeks they documented why each household hadn't adopted — 12 households had partial construction but needed ₹3 500–7 000 to complete; 18 had working toilets but husbands insisted on going outside from habit; 14 had elderly members who found low-pan Indian toilets physically difficult; 6 had a working toilet but used it for storage.

With this segmented picture, the SHG women designed responses for each cluster rather than a single campaign. The Jal Jeevan Mission convergence fund covered the 12 partial-construction households. For the habit cluster, male relatives of SHG women had private conversations — peer to peer, not authority to villager. The elderly cluster received raised-seat retrofits (total cost ₹18 000, funded by a Surat-based diaspora donor found through a Facebook appeal). The storage cluster got a notice from the Panchayat secretary after the sarpanch was briefed.

In eleven weeks, all 50 households were using their toilets. The block received its ODF-Plus certificate in March 2026.

**What worked:** Household-level diagnosis before solution. Segmenting the problem into clusters with different responses. Peer-to-peer persuasion for the habit cluster — no official pressure needed.`,
    metrics: {
      households_targeted: 50,
      households_converted: 50,
      partial_construction_funded: 12,
      retrofit_beneficiaries_elderly: 14,
      weeks_to_odf_certificate: 11,
      total_cost_inr: 96500,
    },
    captured_at: '2026-03-25T00:00:00+05:30',
  },
  {
    id: SUCCESS_IDS.mumbaiFootpath,
    slug: 'mumbai-ward-footpath-relaid-420m',
    kind: 'success',
    locality_id: '10000000-0000-0000-0000-000000000011', // Mumbai Ward
    title_en: 'BMC relaid 420 m of footpath in 6 weeks — after three years of ignored complaints',
    body_en: `A 420-metre stretch of footpath near a Mumbai municipal school had been broken since a water-main repair in 2023. After three years of complaints through the BMC app, ward letters, and two visits to the ward office, nothing had changed. A local RWA committee decided to try a different approach.

They documented the stretch exhaustively: 47 geo-tagged photographs, a walking-speed measurement showing pedestrians slowed from 5.2 km/h to 2.8 km/h on the broken section, an injury report (6 falls documented by the school's first-aid register), and a count of people forced onto the road. They also pulled the RTI response showing the repair had been approved and budgeted in the previous year's ward plan.

All of this was packaged into a four-page brief sent simultaneously to: the ward officer, the local councillor, the BMC Commissioner's public grievance cell, and the additional commissioner in charge of roads — and CCed to three Mumbai journalists who cover civic issues.

Within ten days the ward office confirmed a work order had been raised. In 41 days, the footpath was fully relaid. The school principal sent a letter to the ward officer. The RWA shared the outcome on social media, which the ward officer retweeted.

**What worked:** Structured documentation made ignoring expensive. Simultaneous escalation to multiple channels. Public visibility at the end — officials responded faster when the outcome was visible, not just the problem.`,
    metrics: {
      footpath_length_m: 420,
      geo_tagged_photos: 47,
      days_to_work_order: 10,
      days_to_completion: 41,
      years_of_prior_complaints: 3,
    },
    captured_at: '2026-04-02T00:00:00+05:30',
  },

  // =========================================================================
  // FAILURE STORIES (3)
  // =========================================================================
  {
    id: FAILURE_IDS.dharamshalaCompost,
    slug: 'dharamshala-market-compost-bins-abandoned',
    kind: 'failure',
    locality_id: '10000000-0000-0000-0000-000000000003', // Dharamshala
    title_en: 'Dharamshala market composting bins: abandoned after four months',
    body_en: `In early 2025 a group of five volunteers, inspired by the Alappuzha model, raised ₹42 000 and installed eight large community composting bins in and around the McLeod Ganj market. The plan: organic waste deposited by shopkeepers and restaurants would be composted on-site, reducing the pressure on the overloaded municipal collection route.

Within two weeks, the bins were misused. Non-organic waste — plastic bags, thermocol, broken crockery — was being dumped freely. Three bins near the taxi stand were used for general trash disposal within a month. By week six, the volunteers were spending more time clearing contaminants than managing compost. Two bins near the main market were overturned and dragged to the road edge, reportedly by shopkeepers who said they blocked customer access.

The group tried adding locks and labels, then ran two awareness sessions with market association members. Attendance at the sessions was low. By month four the volunteers had burned out, compost quality had degraded to unusable, and the project was abandoned. The bins were donated to a school on the outskirts of town.

**What went wrong:** The group solved the infrastructure problem without solving the behaviour problem. No shopkeeper or restaurant owner had been consulted before installation. The bins were placed where they were convenient to the composting plan, not where they were convenient (or invisible) to the shopkeepers. Municipal sanitation staff were not looped in. There was no accountability mechanism for contamination.

**What the next team should do instead:** Start with a signed commitment from at least six shopkeepers who want to participate before buying a single bin. Place bins where the champion businesses already are. Get the municipal sanitation inspector to do the first contamination check — their authority matters more than a volunteer's.`,
    metrics: {
      bins_installed: 8,
      investment_inr: 42000,
      duration_weeks: 16,
      contamination_rate_pct: 70,
      outcome: 'abandoned',
    },
    captured_at: '2026-01-15T00:00:00+05:30',
  },
  {
    id: FAILURE_IDS.nagalandStrayDogs,
    slug: 'nagaland-stray-dog-sterilization-permission-trap',
    kind: 'failure',
    locality_id: '10000000-0000-0000-0000-000000000007', // Nagaland
    title_en:
      'Nagaland stray dog sterilization drive: ₹80 000 raised, no permission, funds returned',
    body_en: `A Kohima-based youth group identified stray dog bites as a growing problem in their ward — the PHC had recorded 34 bite cases in one year, and two children had required rabies prophylaxis. They researched the Animal Birth Control rules, found a vet team willing to run a three-day spay-neuter camp, and launched a crowdfunding campaign. Within three weeks they had raised ₹80 000 from 140 donors.

Then they applied for municipal permission. The Kohima Municipal Council's animal welfare committee had not met in seven months. There was no online process; the application required a physical submission and a counter signature from the Chief Veterinary Officer of Nagaland, whose office was in a different building and responded to the query by asking the group to re-route the application through the district animal husbandry department.

After eleven weeks of routing and re-routing, the vet team's availability window had closed. The team had moved on to a committed engagement in Assam. The youth group's bank account had been kept in an informal pool — not a registered trust or bank escrow — and holding ₹80 000 informally for eleven weeks created pressure from donors to return funds. The group returned all donations, net of ₹3 200 in payment gateway fees.

The bite problem remains unaddressed.

**What went wrong:** The group sequenced fundraising before permissions. Municipal animal welfare is a notoriously slow channel — the group had no fallback path when the primary channel stalled. The informal fund structure made it legally and socially impossible to hold the money during a multi-month delay.

**What the next team should do instead:** Get a municipal in-principle letter before any public fundraising. Register as a trust or open a zero-balance non-profit bank account so held funds are defensible. Line up two vet teams for two non-overlapping windows.`,
    metrics: {
      funds_raised_inr: 80000,
      donors: 140,
      permission_weeks_waited: 11,
      funds_returned_inr: 76800,
      gateway_fees_lost_inr: 3200,
      outcome: 'abandoned',
    },
    captured_at: '2025-12-10T00:00:00+05:30',
  },
  {
    id: FAILURE_IDS.bengaluruPothole,
    slug: 'bengaluru-ward-pothole-map-no-accountability',
    kind: 'failure',
    locality_id: '10000000-0000-0000-0000-000000000009', // Bengaluru Ward
    title_en: 'Bengaluru ward pothole crowdmap: 200 potholes documented, 0 fixed, team burned out',
    body_en: `In mid-2024, a Bengaluru-based tech professional and a group of six friends built a public Google My Maps layer with 200 geo-tagged potholes across their ward in south Bengaluru. Each pin included a photograph, an approximate size, and a risk rating. The map took three weekends to complete and was shared widely on the ward's resident WhatsApp group — it reached 2 400 shares in 24 hours.

The group submitted the map link and a PDF export to BBMP's Infraspace portal, the ward councillor's office, and the BBMP Commissioner's public grievance email. They received automated acknowledgement tickets for the Infraspace submissions.

Over the next six months, none of the volunteers received a substantive response. Status checks on the Infraspace portal showed tickets in "pending" indefinitely. A follow-up email to the Commissioner's office was unanswered. The ward councillor's PA called once to say the engineer would be in touch — no engineer called.

By month six, the map had not been updated. Three volunteers had moved to other cities. The map remained public but was no longer maintained, and new potholes reported by residents pointing to the map as a channel found no one managing it. A journalist who covered the map in its first week wrote a follow-up six months later: "The map is still there. The potholes are still there."

**What went wrong:** Documentation without a named accountability recipient. The BBMP Infraspace portal has no SLA enforcement — filing a ticket creates no obligation. The group had no leverage: no elected official had committed to an outcome, and there was no public visibility mechanism that would embarrass inaction. The volunteer team was also too small and geographically dispersed to sustain a six-month follow-up.

**What the next team should do instead:** Before building the map, get a single BBMP assistant engineer to agree to a 30-day response commitment on record — even one ward-level official is enough. Run the map as a public dashboard that shows repair status, not just problem status. Time the launch to a ward committee meeting so the data enters the official record.`,
    metrics: {
      potholes_documented: 200,
      map_shares: 2400,
      portal_tickets_filed: 200,
      potholes_fixed: 0,
      months_before_abandonment: 6,
      outcome: 'abandoned',
    },
    captured_at: '2026-01-05T00:00:00+05:30',
  },
];

// =============================================================================
// INSERT
// =============================================================================

async function ensureEditorialProfile(sql: postgres.Sql) {
  await sql`
    insert into public.profiles (id, username)
    values (${EDITORIAL_AUTHOR_ID}, 'editorial')
    on conflict do nothing
  `;
}

async function insertStory(sql: postgres.Sql, story: StorySeed): Promise<void> {
  await sql`
    insert into public.content (
      id, type, slug, author_id, locality_id,
      source_lang, source_modality, visibility, moderation_state, is_editorial
    ) values (
      ${story.id}, 'story', ${story.slug}, ${EDITORIAL_AUTHOR_ID}, ${story.locality_id},
      'en', 'text', 'public', 'visible', true
    )
    on conflict (slug) do update set
      locality_id    = excluded.locality_id,
      updated_at     = now()
  `;

  await sql`
    insert into public.content_i18n (content_id, locale, title, body_md)
    values (${story.id}, 'en', ${story.title_en}, ${story.body_en})
    on conflict (content_id, locale) do update set
      title   = excluded.title,
      body_md = excluded.body_md
  `;

  await sql`
    insert into public.story_details (
      content_id, kind, metrics, captured_at, is_final
    ) values (
      ${story.id}, ${story.kind}, ${sql.json(story.metrics)}, ${story.captured_at}, true
    )
    on conflict (content_id) do update set
      kind        = excluded.kind,
      metrics     = excluded.metrics,
      captured_at = excluded.captured_at,
      is_final    = true,
      updated_at  = now()
  `;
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
    for (const story of STORIES) {
      await insertStory(sql, story);
      console.info(`[seed] story upserted: ${story.slug} (${story.kind})`);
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
    const manifestPath = path.join(manifestDir, `editorial-stories.${env}.${gitSha}.json`);
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          seed: SEED_NAME,
          env,
          gitSha,
          rowCount: count,
          total: STORIES.length,
          success: STORIES.filter((s) => s.kind === 'success').length,
          failure: STORIES.filter((s) => s.kind === 'failure').length,
          ranAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );

    console.info(
      `[seed] ${SEED_NAME} complete — ${count}/${STORIES.length} stories (5 success, 3 failure). Manifest: ${manifestPath}`,
    );
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
