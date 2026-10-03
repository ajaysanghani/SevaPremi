/**
 * Seed 25 editorial problems owned by the SevaPremi Editorial Team.
 * Idempotent: upsert on slug.
 * Run with: pnpm --filter @sevapremi/db seed:editorial-problems         (Test)
 *           pnpm --filter @sevapremi/db seed:editorial-problems:live    (Live)
 */

import postgres from 'postgres';

const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';

const SEED_NAME = 'editorial-problems-v3';

interface EditorialProblem {
  slug: string;
  locality_id: string | null;
  source_lang: string;
  category: string;
  severity: number;
  title_en: string;
  body_en: string;
  title_hi?: string;
  body_hi?: string;
  title_ta?: string;
  body_ta?: string;
  tags: string[];
}

const PROBLEMS: EditorialProblem[] = [
  {
    slug: 'auroville-plastic-waste-beach',
    locality_id: '10000000-0000-0000-0000-000000000001',
    source_lang: 'en',
    category: 'waste',
    severity: 3,
    title_en: 'Plastic waste accumulating on Auroville beach approach road',
    body_en:
      'Tourists visiting the Auroville beach area are leaving behind significant plastic waste. The approach road and nearby dunes have visible accumulation of single-use plastic bottles, bags, and food packaging. Local volunteers clean up weekly but the volume is increasing, particularly on weekends. A sustained waste management plan with bins and signage is needed.',
    tags: ['waste', 'urban', 'tourism'],
  },
  {
    slug: 'tiru-girivalam-road-lighting',
    locality_id: '10000000-0000-0000-0000-000000000002',
    source_lang: 'en',
    category: 'public_safety',
    severity: 4,
    title_en: 'No street lighting on 8 km stretch of Girivalam road — safety hazard at night',
    body_en:
      'The 14-km pradakshina path around Arunachala hill (Girivalam) draws thousands of devotees monthly, many walking at 2–4 AM on auspicious days. An 8-km stretch from the western gate to the southern tank has no functioning street lights. Accidents involving two-wheelers have been reported in the past year. Tamil Nadu Highways Dept has been petitioned twice with no response.',
    tags: ['infra', 'gov-gap'],
  },
  {
    slug: 'dharamshala-mcleodganj-sewage-overflow',
    locality_id: '10000000-0000-0000-0000-000000000003',
    source_lang: 'en',
    category: 'sanitation',
    severity: 5,
    title_en: 'Raw sewage overflow in McLeod Ganj market — 3rd consecutive monsoon',
    body_en:
      'For the third consecutive monsoon season the main storm drain in McLeod Ganj market overflows into the pedestrian lane and adjacent restaurants. The drain capacity has not been upgraded since 2003 despite population tripling due to tourism. Health dept records show elevated coliform counts in the Bhagsunag nala downstream. HIMUDA has approved work but execution has not started.',
    title_hi: 'मैक्लॉड गंज बाज़ार में कच्चे सीवेज का ओवरफ्लो — लगातार तीसरा मानसून',
    body_hi:
      'तीसरे लगातार मानसून सीजन में मैक्लॉड गंज बाज़ार के मुख्य तूफ़ान नाले से कच्चा सीवेज पैदल मार्ग और पास के रेस्तराँ में बह रहा है। HIMUDA ने काम मंजूर किया है लेकिन अभी तक शुरू नहीं हुआ।',
    tags: ['water', 'infra', 'gov-gap'],
  },
  {
    slug: 'bir-paragliding-valley-groundwater',
    locality_id: '10000000-0000-0000-0000-000000000004',
    source_lang: 'en',
    category: 'water',
    severity: 3,
    title_en: 'Bir valley groundwater depleting as tourist homestays multiply',
    body_en:
      'Bir has grown from 3 to 47 registered homestays in 5 years due to paragliding tourism. Locals report borewells that used to yield water at 30 feet now require 90+ feet. The increased wastewater from homestays has no centralised treatment. CGWB has not surveyed the valley since 2019. A hydrogeological assessment and borewell registration system is urgently needed.',
    tags: ['water', 'rural', 'gov-gap'],
  },
  {
    slug: 'guwahati-plastic-brahmaputra-bank',
    locality_id: '10000000-0000-0000-0000-000000000005',
    source_lang: 'en',
    category: 'environment',
    severity: 4,
    title_en: 'Plastic debris piling on Brahmaputra embankment near Fancy Bazar',
    body_en:
      'The northern embankment of the Brahmaputra near Fancy Bazar ghat accumulates plastic waste during high water and is not cleared between flood seasons. River dolphins (Platanista gangetica) have been spotted in this stretch. GMC waste collection does not cover embankment areas. A dedicated riverbank clean-up protocol and NGO partnership is needed.',
    tags: ['environment', 'waste', 'water'],
  },
  {
    slug: 'meghalaya-cherrapunji-water-paradox',
    locality_id: '10000000-0000-0000-0000-000000000006',
    source_lang: 'en',
    category: 'water',
    severity: 4,
    title_en: "Cherrapunji — world's wettest place faces drinking water shortage in dry season",
    body_en:
      'Despite receiving over 11,000 mm of annual rainfall, Sohra (Cherrapunji) faces acute drinking water shortage from November to May each year. Rainwater harvesting infrastructure has decayed. The local PHE pipeline is functional for only 4–5 hours per day. A comprehensive rainwater harvesting revival project was sanctioned in 2022 under AMRUT 2.0 but work has not commenced. Residents travel 4–5 km to fetch water in dry months.',
    tags: ['water', 'gov-gap', 'rural'],
  },
  {
    slug: 'nagaland-kohima-plastic-ban-enforcement',
    locality_id: '10000000-0000-0000-0000-000000000007',
    source_lang: 'en',
    category: 'waste',
    severity: 3,
    title_en: "Kohima's plastic ban is on paper only — enforcement absent after 6 months",
    body_en:
      'Nagaland issued a state-wide single-use plastic ban in October 2024. Six months later, vendors at Kohima Municipal Market are still freely using banned plastics. No penalties have been imposed. Awareness material was not distributed to market associations. The Environment Dept needs to activate the inspection mechanism and designate enforcement officers per ward.',
    tags: ['waste', 'gov-gap'],
  },
  {
    slug: 'patdi-block-open-defecation-school',
    locality_id: '10000000-0000-0000-0000-000000000008',
    source_lang: 'en',
    category: 'sanitation',
    severity: 5,
    title_en: '3 of 7 government schools in Patdi Block have non-functional toilets',
    body_en:
      'A field survey in March 2026 found that 3 of the 7 government primary schools in Patdi taluka (Surendranagar district) have either locked or non-functional toilet blocks. Girls are forced to use open fields, leading to absenteeism particularly during menstruation. SBM Phase II funds were released to these schools in 2023 but the repair work was marked complete without execution. RTI filed, awaiting response.',
    title_hi: 'पाटड़ी तालुका के 7 में से 3 सरकारी स्कूलों में शौचालय बंद या खराब',
    body_hi:
      'मार्च 2026 में किए गए फील्ड सर्वे में पाया गया कि पाटड़ी तालुका के 3 प्राथमिक सरकारी विद्यालयों में शौचालय या तो बंद हैं या खराब। छात्राओं को खुले में जाना पड़ता है। SBM Phase II के तहत मरम्मत की राशि 2023 में जारी की गई थी, लेकिन बिना काम किए पूर्ण दर्शाया गया। RTI दायर की गई है।',
    tags: ['education', 'gov-gap', 'women', 'children'],
  },
  {
    slug: 'bengaluru-ward-13-streetlight-outage',
    locality_id: '10000000-0000-0000-0000-000000000009',
    source_lang: 'en',
    category: 'public_safety',
    severity: 3,
    title_en: '14 streetlights non-functional on Domlur flyover service road for 45 days',
    body_en:
      'The service road below the Domlur flyover (Bengaluru) has had 14 non-functional streetlights for over 45 days. BBMP portal tickets #2024-BNG-78231 and #2024-BNG-78456 were filed but closed without resolution. The stretch is used by women workers from nearby BPOs returning late at night. Two chain-snatching incidents have been reported in this period.',
    tags: ['infra', 'gov-gap'],
  },
  {
    slug: 'pune-ward-hadapsar-waterlogging-road',
    locality_id: '10000000-0000-0000-0000-000000000010',
    source_lang: 'en',
    category: 'transport',
    severity: 3,
    title_en: 'Hadapsar main road floods knee-deep every monsoon — same patch 4 years running',
    body_en:
      'A 200-metre stretch of the Hadapsar–Mundhwa road floods to knee depth every monsoon due to a blocked stormwater culvert. PMC has resurfaced the road twice without clearing the culvert root cause. The same flooding has been photographed and reported for 4 consecutive years. A contractor inspection report obtained via RTI confirms the culvert blockage was noted in 2023 but no action was taken.',
    tags: ['infra', 'water', 'gov-gap'],
  },
  {
    slug: 'mumbai-ward-dharavi-water-pressure',
    locality_id: '10000000-0000-0000-0000-000000000011',
    source_lang: 'en',
    category: 'water',
    severity: 4,
    title_en: 'Dharavi: upper floors of 5-storey chawls receive no water pressure for 8 months',
    body_en:
      "Residents on floors 4 and 5 of chawls in Dharavi's sector 7 have not received adequate water pressure since August 2025. MCGM records show the main feeder pipe for this sector was last replaced in 2001. Ward office complaint numbers W/E-2025-4521 and W/E-2025-5103 were acknowledged but no action taken. Residents pay private tankers Rs 80/day supplementing MCGM supply.",
    tags: ['water', 'infra', 'gov-gap'],
  },
  {
    slug: 'jaipur-walled-city-lead-pipes',
    locality_id: '10000000-0000-0000-0000-000000000012',
    source_lang: 'en',
    category: 'health',
    severity: 5,
    title_en: 'Lead-contaminated water pipes in Jaipur Walled City — children at risk',
    body_en:
      'A 2025 TERI study found elevated lead levels (14–22 µg/L, WHO limit 10 µg/L) in tap water samples from 8 localities within the Jaipur Walled City heritage area. The plumbing dates to pre-independence era. PHED acknowledged the findings but has not begun pipe replacement. Schools in the area use the same supply. Long-term lead exposure is a documented cause of cognitive impairment in children.',
    title_hi: 'जयपुर की प्राचीर के अंदर सीसा-युक्त पाइप — बच्चों को खतरा',
    body_hi:
      'एक 2025 TERI अध्ययन में जयपुर वाल्ड सिटी के 8 इलाकों में नल के पानी में WHO सीमा से अधिक सीसा पाया गया। PHED ने निष्कर्षों को स्वीकार किया है लेकिन पाइप बदलने का काम शुरू नहीं किया।',
    tags: ['health', 'water', 'children', 'gov-gap'],
  },
  {
    slug: 'auroville-solar-microgrid-permit-stall',
    locality_id: '10000000-0000-0000-0000-000000000001',
    source_lang: 'en',
    category: 'energy',
    severity: 2,
    title_en: 'Auroville solar microgrid expansion blocked by TANGEDCO permit backlog',
    body_en:
      "Auroville has operated a 2.5 MW solar microgrid since 2018. An expansion to 5 MW was approved by the Auroville Foundation in 2024 but TANGEDCO's grid-tie permit (required for net-metering) has been pending for 14 months. The expansion would power 600+ households and remove 2,400 tonnes CO₂/year. Three escalation letters have been sent with no reply.",
    tags: ['energy', 'gov-gap', 'environment'],
  },
  {
    slug: 'tiru-temple-queue-shade-heatwave',
    locality_id: '10000000-0000-0000-0000-000000000002',
    source_lang: 'en',
    category: 'health',
    severity: 3,
    title_en: 'Pilgrims queue 4+ hours in open sun at Arunachaleswarar temple — heat casualties',
    body_en:
      'Summer darshan queues at Arunachaleswarar temple in Tiruvannamalai now stretch 4–6 hours. The open-air queue has no shade structures for a 600-metre stretch near the 100-feet Raja Gopuram. Two pilgrim heat-stroke casualties were reported in May 2025. HR&CE board has funds allocated for shade sheds since 2023 but tenders were cancelled twice. Temporary measures (water distribution) exist but inadequate.',
    tags: ['health', 'gov-gap', 'tourism'],
  },
  {
    slug: 'bir-school-road-landslide-risk',
    locality_id: '10000000-0000-0000-0000-000000000004',
    source_lang: 'en',
    category: 'public_safety',
    severity: 5,
    title_en:
      'Bir: only road to government school has active landslide zone — children walk through debris',
    body_en:
      'The 2-km road connecting Bir village to Govt. Primary School has an unstable slope that has produced debris flows in 2023 and 2024 monsoon. Children must cross the debris zone daily. An alternative path exists but is 6 km longer. HP PWD has classified the slope as "medium risk" but no stabilisation work has been done. Parents submitted a petition with 200 signatures in November 2025 with no response.',
    tags: ['infra', 'children', 'gov-gap', 'rural'],
  },
  {
    slug: 'guwahati-kamakhya-plastic-offering',
    locality_id: '10000000-0000-0000-0000-000000000005',
    source_lang: 'en',
    category: 'environment',
    severity: 3,
    title_en: 'Kamakhya temple hill: 12 tonnes of plastic offering waste monthly, no recycling',
    body_en:
      'An estimated 12 tonnes of plastic packaging from puja offerings is generated monthly on Nilachal hill (Kamakhya temple, Guwahati). The hill has no segregation infrastructure; mixed waste is sent to the Bharalumukh dump. A zero-waste-pilgrim initiative was proposed by Assam Tourism in 2024 but has not been piloted. Plastic-free alternatives for prasad packaging are commercially available.',
    tags: ['waste', 'environment', 'tourism', 'gov-gap'],
  },
  {
    slug: 'meghalaya-jaintia-coal-acid-stream',
    locality_id: '10000000-0000-0000-0000-000000000006',
    source_lang: 'en',
    category: 'environment',
    severity: 5,
    title_en: 'Acidic drainage from abandoned coal mines killing streams in Jaintia Hills',
    body_en:
      'Abandoned rat-hole coal mines in Jaintia Hills continue to leach acid mine drainage (pH 2.5–3.5) into the Lukha and Myntdu rivers, killing aquatic life. NGT banned rat-hole mining in 2014 but post-ban restoration of abandoned mines has not happened. The Meghalaya govt has received Rs 47 crore under National Mineral Development Fund for remediation; utilisation is minimal. A structured mine-closure and stream remediation programme is urgently needed.',
    tags: ['environment', 'water', 'gov-gap'],
  },
  {
    slug: 'patdi-block-anganwadi-hot-meals',
    locality_id: '10000000-0000-0000-0000-000000000008',
    source_lang: 'en',
    category: 'health',
    severity: 4,
    title_en: '4 of 12 Anganwadi centres in Patdi serve cold / no supplementary nutrition',
    body_en:
      'An ICDS monitoring visit in February 2026 found that 4 of 12 Anganwadi centres in Patdi block were serving either cold meals or no supplementary nutrition on the day of inspection. The hot cooked meal norm under Poshan 2.0 was not being met. Two centres had empty LPG cylinders for 3+ weeks. Affected children include 87 undernourished (SAM/MAM) on register. Block CDPO has been informed but no corrective action documented.',
    title_hi: 'पाटड़ी के 12 में से 4 आँगनवाड़ी केंद्रों में गर्म खाना नहीं मिल रहा',
    body_hi:
      'फरवरी 2026 की निरीक्षण में पाया गया कि 4 आँगनवाड़ी केंद्रों में गर्म भोजन नहीं दिया जा रहा। दो केंद्रों में 3 हफ्तों से एलपीजी सिलेंडर खाली हैं। कुपोषित बच्चों की संख्या 87 है।',
    tags: ['health', 'children', 'gov-gap', 'rural'],
  },
  {
    slug: 'bengaluru-ward-bellandur-foam',
    locality_id: '10000000-0000-0000-0000-000000000009',
    source_lang: 'en',
    category: 'environment',
    severity: 4,
    title_en: 'Bellandur Lake foam and fire — 11 years of court orders, no resolution',
    body_en:
      'Bellandur Lake continues to generate toxic foam (visible from Bengaluru International Airport) and has caught fire multiple times due to phosphate and nitrogen pollution from untreated sewage. NGT has issued remediation orders since 2015. As of 2026, the three STPs commissioned for the lake are operating at 40–60% capacity and the incoming sewage volume exceeds design capacity. A comprehensive catchment-area sewage audit and STP upgrade is needed.',
    tags: ['environment', 'water', 'gov-gap'],
  },
  {
    slug: 'nagaland-horn-bill-festival-waste',
    locality_id: '10000000-0000-0000-0000-000000000007',
    source_lang: 'en',
    category: 'waste',
    severity: 3,
    title_en: 'Hornbill Festival generates 40+ tonnes of waste daily with no segregation at source',
    body_en:
      'The 10-day Hornbill Festival at Kisama Heritage Village attracts 250,000+ visitors and generates an estimated 40–50 tonnes of waste per day. Segregation bins were introduced in 2023 but compliance is under 20% based on spot checks. Waste is transported to the Dimapur landfill without processing. A model "zero-waste festival" framework exists (Sunburn, Rann Utsav references) but has not been adopted. The Nagaland Tourism Dept has budget flexibility under Swadesh Darshan 2.0.',
    tags: ['waste', 'tourism', 'gov-gap'],
  },
  {
    slug: 'pune-ward-warje-air-quality',
    locality_id: '10000000-0000-0000-0000-000000000010',
    source_lang: 'en',
    category: 'environment',
    severity: 4,
    title_en: 'Warje–Malwadi residents report respiratory issues from new stone-crusher cluster',
    body_en:
      'Since October 2025, a cluster of 7 stone crushers has operated near residential areas in Warje-Malwadi. PM10 levels measured by residents using consumer monitors exceed NAAQS by 3–4x on operational days. MPCB received 12 complaints; one inspection notice was issued but no suspension. Local doctors report a 30% increase in respiratory OPD visits in Q4 2025 compared to Q4 2024.',
    tags: ['air', 'health', 'gov-gap'],
  },
  {
    slug: 'mumbai-ward-mankhurd-flooding',
    locality_id: '10000000-0000-0000-0000-000000000011',
    source_lang: 'en',
    category: 'transport',
    severity: 4,
    title_en:
      'Mankhurd–Chembur arterial road floods within 1 hour of heavy rain — 2 hours on record',
    body_en:
      "The Mankhurd–Chembur arterial road (MM Chari Marg) floods within 60 minutes of sustained heavy rain (>40 mm/hr), cutting off access for 300,000+ residents to the Eastern Express Highway. The 2024 audit by MCGM Hydraulics Dept identified a storm-drain bottleneck at the railway overbridge but no works order has been issued. Flooding persists even after MCGM's Rs 14,000 crore Brihanmumbai Stormwater Disposal System (BRIMSTOWAD) project claimed completion in this ward.",
    tags: ['infra', 'water', 'gov-gap'],
  },
  {
    slug: 'auroville-arikamedu-heritage-encroachment',
    locality_id: '10000000-0000-0000-0000-000000000001',
    source_lang: 'en',
    category: 'governance',
    severity: 3,
    title_en: 'Arikamedu archaeological site (Puducherry) facing encroachment from construction',
    body_en:
      'Arikamedu, a 2,000-year-old Indo-Roman trade site on the Ariyankuppam river near Auroville, has documented encroachment from a residential construction project on its southern edge. ASI records show the site boundary but signage is absent. Local archaeologists have flagged the issue to ASI Chennai circle since November 2025 with no site inspection. The site is unprotected under any heritage act despite its national significance.',
    tags: ['gov-gap', 'governance'],
  },
  {
    slug: 'guwahati-urban-flood-encroachment-wetlands',
    locality_id: '10000000-0000-0000-0000-000000000005',
    source_lang: 'en',
    category: 'environment',
    severity: 5,
    title_en:
      'Guwahati floods worsen as wetlands are encroached for housing — 45,000 affected in 2025',
    body_en:
      "Guwahati's urban flood events (July\u2013September 2025) affected 45,000 residents, a 40% increase from 2024. A satellite analysis by IIT Guwahati maps significant reduction in wetland area (beel/bheel) in the southern and eastern growth corridors since 2018. These wetlands served as natural retention basins. GMC's URDPFI master plan designates them as 'green zones' but enforcement has been absent. A wetland demarcation and encroachment survey is needed as a first step.",
    tags: ['environment', 'water', 'governance', 'gov-gap'],
  },
  {
    slug: 'jaipur-heritage-zone-hoarding-violation',
    locality_id: '10000000-0000-0000-0000-000000000012',
    source_lang: 'en',
    category: 'governance',
    severity: 2,
    title_en: 'Illegal commercial hoardings disfiguring Jaipur core heritage zone — JMC inactive',
    body_en:
      "UNESCO-recognised Jaipur Walled City heritage zone regulations prohibit commercial hoardings larger than 2 sq ft on heritage-listed structures. A February 2026 survey documents 47 non-compliant hoardings on 12 Bazaar streets. JMC has the authority to remove them but has not issued notices. Annual hoarding licence revenue is believed to deter enforcement. UNESCO's World Heritage Committee had flagged this concern in its 2023 state-of-conservation report.",
    tags: ['governance', 'gov-gap', 'tourism'],
  },
];

async function main() {
  const sql = postgres(process.env.DATABASE_URL!);

  try {
    // Ensure the editorial profile exists before FK inserts
    await sql`
      insert into public.profiles (id, username)
      values (${EDITORIAL_AUTHOR_ID}, 'editorial')
      on conflict do nothing
    `;

    // Idempotency: skip if already run
    const existing = await sql`
      select seed_name from seed_runs where seed_name = ${SEED_NAME}
    `;
    if (existing.length > 0) {
      console.info(`[seed] ${SEED_NAME} already ran — skipping.`);
      await sql.end();
      return;
    }

    let rowCount = 0;

    for (const p of PROBLEMS) {
      // Upsert content shell
      const [post] = await sql`
        insert into content (
          type, slug, author_id, locality_id, source_lang,
          visibility, moderation_state, is_editorial, tags_cache
        ) values (
          'problem', ${p.slug}, ${EDITORIAL_AUTHOR_ID}, ${p.locality_id},
          ${p.source_lang}, 'public', 'visible', true,
          ${sql.array(p.tags)}
        )
        on conflict (slug) do update set
          tags_cache  = excluded.tags_cache,
          updated_at  = now()
        returning id
      `;
      const contentId: string = post!.id;

      // Upsert problem_details
      await sql`
        insert into problem_details (content_id, severity, status, category)
        values (${contentId}, ${p.severity}, 'reported', ${p.category})
        on conflict (content_id) do update set
          severity = excluded.severity,
          category = excluded.category
      `;

      // Upsert English i18n
      await sql`
        insert into content_i18n (content_id, locale, title, body_md)
        values (${contentId}, 'en', ${p.title_en}, ${p.body_en})
        on conflict (content_id, locale) do update set
          title = excluded.title,
          body_md = excluded.body_md
      `;

      // Upsert Hindi i18n if provided
      if (p.title_hi && p.body_hi) {
        await sql`
          insert into content_i18n (content_id, locale, title, body_md)
          values (${contentId}, 'hi', ${p.title_hi}, ${p.body_hi})
          on conflict (content_id, locale) do update set
            title = excluded.title,
            body_md = excluded.body_md
        `;
      }

      // Upsert Tamil i18n if provided
      if (p.title_ta && p.body_ta) {
        await sql`
          insert into content_i18n (content_id, locale, title, body_md)
          values (${contentId}, 'ta', ${p.title_ta}, ${p.body_ta})
          on conflict (content_id, locale) do update set
            title = excluded.title,
            body_md = excluded.body_md
        `;
      }

      rowCount++;
      console.info(`[seed] upserted ${p.slug}`);
    }

    // Record the run
    const ranBy =
      process.env.SEED_LIVE === '1' ? `manual:${process.env.SEED_RAN_BY ?? 'unknown'}` : 'ci';
    await sql`
      insert into seed_runs (seed_name, ran_by, row_count)
      values (${SEED_NAME}, ${ranBy}, ${rowCount})
      on conflict (seed_name) do update set
        ran_at    = now(),
        ran_by    = excluded.ran_by,
        row_count = excluded.row_count
    `;

    console.info(`[seed] ${SEED_NAME} complete — ${rowCount} problems seeded.`);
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
