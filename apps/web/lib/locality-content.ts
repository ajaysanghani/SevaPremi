import type { LocalityLayer } from '@sevapremi/validators';

// Editorial source for the per-locality hub at /[locale]/localities/<slug>.
// Hand-curated — no AI generation (hard rule 3). Description must give the
// reader a concrete sense of place; challenges are the 3 most-cited civic
// issues we expect a Saathi or Donor to want to act on first.
//
// Slice 1 covered the 11 priority pilot localities; P4.1.1 (04 Jul 2026)
// added the pilot-geographies-v2 subtree (Meghalaya, Nagaland, Patdi,
// Koramangala/Aundh upgrades). Long-tail slugs 404 cleanly until P2.2
// widens this catalog further.

export type LocalityCrumb = {
  label_en: string;
  // Slug of the parent locality if it also has a hub; otherwise null
  // (the breadcrumb still renders the label, just not as a link).
  slug: string | null;
};

export type LocalityContent = {
  slug: string;
  label_en: string;
  layer: LocalityLayer;
  // What kind of place is this in plain language — shows under the title.
  one_liner_en: string;
  // 1–3 sentences. Concrete, founder-grade, no marketing fluff. Aim < 400 chars.
  description_en: string;
  // Exactly 3 — the dominant civic challenges in this locality today.
  challenges_en: readonly [string, string, string];
  // Innermost → outermost. Used for the breadcrumb in the header.
  // E.g. for McLeod Ganj: [Dharamshala, Kangra district, Himachal Pradesh, India].
  breadcrumb_en: readonly LocalityCrumb[];
};

export const LOCALITY_CONTENT: Readonly<Record<string, LocalityContent>> = {
  dharamshala: {
    slug: 'dharamshala',
    label_en: 'Dharamshala',
    layer: 'area_cluster',
    one_liner_en: 'Hill town and seat of the Tibetan diaspora, Kangra district, Himachal Pradesh.',
    description_en:
      'A Western-Himalayan town of around 60,000 spread across Lower Dharamshala, Kotwali Bazaar, and the upper sub-areas of McLeod Ganj, Bhagsu, and Naddi. Tourism, the Central Tibetan Administration, and a year-round trekking economy strain water, waste collection, and parking on a steep, terraced topography.',
    challenges_en: [
      'Solid waste collection failing on the upper Bhagsu / McLeod Ganj loops during peak season',
      'Drinking water from natural springs over-drawn; tanker dependence rising every summer',
      'Unsafe pedestrian access on the Dharamshala–McLeod Ganj road; no functional footpath',
    ],
    breadcrumb_en: [
      { label_en: 'Kangra district', slug: null },
      { label_en: 'Himachal Pradesh', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  'mcleod-ganj': {
    slug: 'mcleod-ganj',
    label_en: 'McLeod Ganj',
    layer: 'locality',
    one_liner_en:
      'Upper Dharamshala suburb; home to His Holiness the Dalai Lama and the Tibetan exile community.',
    description_en:
      'A 1 km² ridge-top neighbourhood at 2,082 m. Permanent population around 11,000; tourist footfall multiplies that several times a year. The civic load — narrow lanes, parking spillover, monastery and café crowding — is concentrated on a single arterial road that becomes impassable during festivals and long weekends.',
    challenges_en: [
      'Single-road bottleneck on the Dharamkot turn during peak season',
      'Source-segregation poor; restaurant waste mixes with monastery and household waste',
      'Public toilets near the main square inadequate for the daily floating population',
    ],
    breadcrumb_en: [
      { label_en: 'Dharamshala', slug: 'dharamshala' },
      { label_en: 'Kangra district', slug: null },
      { label_en: 'Himachal Pradesh', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  bir: {
    slug: 'bir',
    label_en: 'Bir',
    layer: 'locality',
    one_liner_en:
      'Small village and South-Asia’s largest paragliding hub, Kangra district, Himachal Pradesh.',
    description_en:
      'A village of around 4,000 permanent residents that hosts an international paragliding World Cup. Bir Tibetan Colony, the launch and landing fields, and Chaugan host a transient population of pilots, trainees, and digital nomads several times the local count for nine months of the year.',
    challenges_en: [
      'Plastic and food-packaging waste accumulating around the landing field with no scientific disposal',
      'Homestay water bills passed to over-stressed local borewells; municipal piped supply absent',
      'Road from Baijnath narrow and unrepaired despite tourism revenue flowing through the panchayat',
    ],
    breadcrumb_en: [
      { label_en: 'Kangra district', slug: null },
      { label_en: 'Himachal Pradesh', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  auroville: {
    slug: 'auroville',
    label_en: 'Auroville',
    layer: 'area_cluster',
    one_liner_en:
      'International township straddling the Tamil Nadu–Puducherry border; Viluppuram district.',
    description_en:
      'A 20 km² experimental township founded in 1968 with a charter under UNESCO recognition. About 3,300 residents from 60+ countries plus the surrounding Tamil villages of Kuilapalayam, Edayanchavadi, and Kottakarai. The civic mosaic spans Auroville’s own zonal infrastructure, TN panchayat services, and Puducherry administration along the eastern edge.',
    challenges_en: [
      'Aquifer drawdown from the township and surrounding bore farms — long-term water security under stress',
      'Plastic and construction-debris flow from outside the green belt into the canyons',
      'Cross-jurisdiction enforcement gaps where TN, Puducherry, and Auroville Foundation responsibilities overlap',
    ],
    breadcrumb_en: [
      { label_en: 'Viluppuram district', slug: null },
      { label_en: 'Tamil Nadu', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  tiruvannamalai: {
    slug: 'tiruvannamalai',
    label_en: 'Tiruvannamalai',
    layer: 'city',
    one_liner_en:
      'Spiritual town at the foot of Arunachala hill; Tiruvannamalai district, Tamil Nadu.',
    description_en:
      'A municipality of around 145,000 anchored by the Annamalaiyar temple and Arunachala. Full-moon Girivalam draws lakhs of pilgrims who circumambulate the hill on a single 14 km road; the resident civic system is calibrated for a fraction of that load. Ramana Maharshi and Sri Ramana Ashram bring a steady international resident community.',
    challenges_en: [
      'Girivalam-night sanitation: temporary toilets and waste collection insufficient for full-moon footfall',
      'Forest fires on Arunachala in summer; no community-trained first-response cohort',
      'Pilgrim-housing pressure pushing rents up faster than ASHA and Anganwadi staff can absorb',
    ],
    breadcrumb_en: [
      { label_en: 'Tiruvannamalai district', slug: null },
      { label_en: 'Tamil Nadu', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  'bengaluru-urban': {
    slug: 'bengaluru-urban',
    label_en: 'Bengaluru Urban',
    layer: 'district',
    one_liner_en: 'India’s tech capital and one of the fastest-growing metros; Karnataka.',
    description_en:
      'An 8 million+ metropolis split across BBMP’s 243 wards and several adjacent panchayats. SevaPremi pilots concentrate on Indiranagar, Koramangala, Jayanagar, and HSR Layout — high-density mixed-use wards where every classic Indian-metro stress shows up at once: water, waste, traffic, encroachment, and lake rejuvenation politics.',
    challenges_en: [
      'Lake encroachment and sewage inflow — Bellandur, Varthur, and Agara as flagship cases',
      'Water-tanker dependence in tech-park belts; piped Cauvery supply intermittent or absent',
      'Storm-drain failure causing seasonal flooding even in well-resourced wards',
    ],
    breadcrumb_en: [
      { label_en: 'Karnataka', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  'patdi-block': {
    slug: 'patdi-block',
    label_en: 'Patdi Block',
    layer: 'area_cluster',
    one_liner_en:
      'Rural taluka on the eastern edge of the Little Rann of Kutch; Surendranagar district, Gujarat.',
    description_en:
      'A semi-arid block of around 65 villages and 200,000 people. Salt-pan workers (Agariya) migrate seasonally into the Rann; agriculture leans on bore-irrigated cotton and groundnut. There is no anchor town — Dasada and Dhrangadhra are the closest market hubs. Civic delivery flows through the Block Development Office and the gram panchayats.',
    challenges_en: [
      'Drinking-water salinity rising in fluoride-affected villages; Jal Jeevan piped reach incomplete',
      'Agariya children miss 4–6 months of school each year following families into the Rann',
      'PHC nearest 8–15 km from many villages; ambulance response unreliable on unpaved roads',
    ],
    breadcrumb_en: [
      { label_en: 'Surendranagar district', slug: null },
      { label_en: 'Gujarat', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  guwahati: {
    slug: 'guwahati',
    label_en: 'Guwahati',
    layer: 'city',
    one_liner_en: 'Largest city of Northeast India and the economic gateway to Assam.',
    description_en:
      'A municipal corporation of around 1.1 million on the south bank of the Brahmaputra. Hills inside the city (Kamakhya, Nilachal, Narakasur), seasonal flooding from the Bharalu and Bahini, and rapid peripheral growth into Dispur and Six Mile make Guwahati’s civic profile distinct from any other Indian metro.',
    challenges_en: [
      'Urban flooding from the Bharalu — a few hours of rain stalls Beltola, Anil Nagar, Rukmini Gaon',
      'Plastic and construction debris choking the city’s natural drains and beel water bodies',
      'Hill encroachment and landslide risk in monsoon, especially Kamakhya and Narakasur slopes',
    ],
    breadcrumb_en: [
      { label_en: 'Kamrup Metropolitan district', slug: null },
      { label_en: 'Assam', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  shillong: {
    slug: 'shillong',
    label_en: 'Shillong',
    layer: 'city',
    one_liner_en: 'Capital of Meghalaya and the “Scotland of the East”; East Khasi Hills district.',
    description_en:
      'A hill capital of around 350,000 at 1,525 m. The Khasi tribal majority governs alongside an autonomous district council that runs land and forest matters in parallel with the state government — a layered civic system unique to the Sixth-Schedule areas of the Northeast. Iewduh (Bara Bazar) is one of Asia’s oldest open-air markets.',
    challenges_en: [
      'Mawlai and Iewduh waste handling overwhelmed; no scientific landfill for the city',
      'Umkhrah and Umshyrpi rivers running through the city now severely polluted',
      'Traffic congestion on Police Bazaar / GS Road choking emergency response and school routes',
    ],
    breadcrumb_en: [
      { label_en: 'East Khasi Hills district', slug: null },
      { label_en: 'Meghalaya', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  pune: {
    slug: 'pune',
    label_en: 'Pune',
    layer: 'district',
    one_liner_en: 'Cultural capital of Maharashtra and a fast-growing tech and education hub.',
    description_en:
      'A district anchored by the PMC and PCMC municipal corporations with a combined population of around 7 million. SevaPremi pilots focus on Koregaon Park, Aundh, and Hadapsar — wards spanning legacy cantonment areas, IT corridors, and integrated townships where infrastructure ages at very different rates side by side.',
    challenges_en: [
      'Hill-cutting on the Baner–Sus and Mhalunge ridges accelerating with high-rise approvals',
      'Mula-Mutha river pollution from untreated sewage despite repeated NGT orders',
      'Construction dust and PM2.5 spiking in winter as new metro and ring-road work continues',
    ],
    breadcrumb_en: [
      { label_en: 'Maharashtra', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  'mumbai-suburban': {
    slug: 'mumbai-suburban',
    label_en: 'Mumbai Suburban',
    layer: 'district',
    one_liner_en: 'India’s most densely populated district; Maharashtra.',
    description_en:
      'About 9.4 million people across the western and central suburbs from Bandra to Dahisar and Kurla to Mulund. SevaPremi pilots track Bandra, Andheri, and Powai — wards where high-end real estate, mid-rise societies, and large slum settlements (Behrampada, Jogeshwari, JVLR pockets) sit within the same K- and L-ward boundaries.',
    challenges_en: [
      'Storm-water and Mithi-river flooding hitting the same low-lying spots every monsoon',
      'Coastal-road and metro construction debris being dumped into mangrove and creek edges',
      'Open garbage and waterlogging in suburban slum pockets despite a high BMC capex base',
    ],
    breadcrumb_en: [
      { label_en: 'Maharashtra', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  // ---------------------------------------------------------------------
  // P4.1.1 pilot-geographies-v2 subtree (04 Jul 2026)
  // ---------------------------------------------------------------------

  vanur: {
    slug: 'vanur',
    label_en: 'Vanur',
    layer: 'area_cluster',
    one_liner_en: 'Taluk in Viluppuram district, Tamil Nadu; administrative home of Auroville.',
    description_en:
      'A rural taluk on the Tamil Nadu coastal plain, holding Auroville and the surrounding Tamil villages within its jurisdiction. Civic delivery runs through the taluk administration and gram panchayats alongside Auroville’s own zonal infrastructure.',
    challenges_en: [
      'Groundwater drawdown across the taluk from bore-irrigated agriculture and township growth',
      'Rural road and drainage maintenance lagging population growth near the Auroville green belt',
      'Coordination gaps between panchayat, taluk, and Auroville Foundation service boundaries',
    ],
    breadcrumb_en: [
      { label_en: 'Viluppuram district', slug: null },
      { label_en: 'Tamil Nadu', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  'baijnath-tehsil': {
    slug: 'baijnath-tehsil',
    label_en: 'Baijnath Tehsil',
    layer: 'area_cluster',
    one_liner_en: 'Tehsil in Kangra district, Himachal Pradesh; home to Bir and Billing.',
    description_en:
      'A Himalayan-foothill tehsil covering Bir, Billing, and the surrounding villages of the Baijnath sub-division. Tourism (paragliding, monasteries) and agriculture share the same narrow mountain roads and seasonal water supply.',
    challenges_en: [
      'Tehsil-wide road network narrow and slow to repair despite tourism revenue',
      'Seasonal water stress as tourist inflow multiplies demand on village borewells',
      'Landslide and slope-stability monitoring thin across the tehsil’s hill villages',
    ],
    breadcrumb_en: [
      { label_en: 'Kangra district', slug: null },
      { label_en: 'Himachal Pradesh', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  'east-khasi-hills': {
    slug: 'east-khasi-hills',
    label_en: 'East Khasi Hills',
    layer: 'district',
    one_liner_en: 'District of Meghalaya holding Shillong, Pynursla, and Mawlynnong.',
    description_en:
      'A Sixth-Schedule district where the state government and the Khasi Hills Autonomous District Council share jurisdiction over land and forest matters. Spans the state capital Shillong down through the Pynursla block to Mawlynnong on the Bangladesh border.',
    challenges_en: [
      'Waste management inconsistent outside Shillong municipal limits',
      'Rural roads through the block-level villages washed out most monsoons',
      'Layered state / ADC governance slows civic response in border villages',
    ],
    breadcrumb_en: [
      { label_en: 'Meghalaya', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  'kohima-district': {
    slug: 'kohima-district',
    label_en: 'Kohima District',
    layer: 'district',
    one_liner_en: 'District of Nagaland holding the state capital Kohima and Khonoma village.',
    description_en:
      'A hill district in the Naga Hills, seat of the state capital and home to Khonoma, India’s first green village. Angami Naga customary land governance runs alongside district administration across the district’s villages.',
    challenges_en: [
      'Seismic and landslide risk high across the district’s steep terrain',
      'District-road connectivity to outlying villages weak in monsoon',
      'Waste management capacity concentrated in Kohima city, thin elsewhere',
    ],
    breadcrumb_en: [
      { label_en: 'Nagaland', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  bengaluru: {
    slug: 'bengaluru',
    label_en: 'Bengaluru',
    layer: 'city',
    one_liner_en: 'India’s IT capital; metro city within Bengaluru Urban district, Karnataka.',
    description_en:
      'A metro of roughly 1.4 crore anchored by IT services, technology, and higher education. Koramangala, Indiranagar, and HSR Layout carry the highest density of SevaPremi activity — mixed-use wards where tech-park growth outpaces civic infrastructure built for a much smaller city.',
    challenges_en: [
      'Lake encroachment and sewage inflow across the city’s wetland network',
      'Water-tanker dependence in tech-corridor wards where piped Cauvery supply is intermittent',
      'Storm-drain failure causing seasonal flooding even in well-resourced wards',
    ],
    breadcrumb_en: [
      { label_en: 'Bengaluru Urban', slug: 'bengaluru-urban' },
      { label_en: 'Karnataka', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  'pune-city': {
    slug: 'pune-city',
    label_en: 'Pune',
    layer: 'city',
    one_liner_en:
      'Metro city within Pune district, Maharashtra; IT, education, and manufacturing hub.',
    description_en:
      'A metro of roughly 42 lakh spanning PMC and PCMC jurisdiction. Aundh, Koregaon Park, and Hadapsar carry the bulk of SevaPremi activity — legacy cantonment areas, IT corridors, and integrated townships ageing at very different rates side by side.',
    challenges_en: [
      'Hill-cutting on the Baner–Sus and Mhalunge ridges accelerating with high-rise approvals',
      'Mula-Mutha river pollution from untreated sewage despite repeated NGT orders',
      'Construction dust and PM2.5 spiking in winter as metro and ring-road work continues',
    ],
    breadcrumb_en: [
      { label_en: 'Pune district', slug: 'pune' },
      { label_en: 'Maharashtra', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  beltola: {
    slug: 'beltola',
    label_en: 'Beltola',
    layer: 'locality',
    one_liner_en: 'Suburb of Guwahati, Assam, on the Bharalu river floodplain.',
    description_en:
      'A fast-growing residential and market suburb on Guwahati’s southern edge. Sits low on the Bharalu catchment, so the suburb absorbs the worst of the city’s monsoon flooding before it reaches the core.',
    challenges_en: [
      'Urban flooding from the Bharalu — a few hours of rain routinely stalls the suburb',
      'Unplanned residential growth outpacing drainage and road capacity',
      'Solid waste collection inconsistent on the suburb’s newer residential lanes',
    ],
    breadcrumb_en: [
      { label_en: 'Guwahati', slug: 'guwahati' },
      { label_en: 'Kamrup Metropolitan district', slug: null },
      { label_en: 'Assam', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  patdi: {
    slug: 'patdi',
    label_en: 'Patdi',
    layer: 'locality',
    one_liner_en: 'Nagar panchayat town on the edge of the Little Rann of Kutch, Gujarat.',
    description_en:
      'A market town of around 25,000 serving the Patdi block’s salt-pan (Agariya) and agricultural economy. The nearest anchor for schooling, healthcare, and trade for the surrounding villages, including Kharaghoda.',
    challenges_en: [
      'Drinking-water salinity affecting the town and its fluoride-prone surrounding villages',
      'PHC and ambulance response strained for villages 8–15 km out on unpaved roads',
      'Seasonal Agariya out-migration disrupts schooling for salt-pan families’ children',
    ],
    breadcrumb_en: [
      { label_en: 'Patdi Block', slug: 'patdi-block' },
      { label_en: 'Surendranagar district', slug: null },
      { label_en: 'Gujarat', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  kharaghoda: {
    slug: 'kharaghoda',
    label_en: 'Kharaghoda',
    layer: 'locality',
    one_liner_en: 'Salt-pan village on the Little Rann of Kutch, Patdi block, Gujarat.',
    description_en:
      'A village of around 10,000 whose economy runs almost entirely on salt production in the Rann. Agariya families migrate seasonally into the salt pans, straining continuity of schooling and healthcare access back in the village.',
    challenges_en: [
      'Salt-pan work conditions expose Agariya families to extreme heat with little protective infrastructure',
      'Drinking water trucked in seasonally; local sources brackish',
      'Children miss months of school each year following families into the Rann',
    ],
    breadcrumb_en: [
      { label_en: 'Patdi Block', slug: 'patdi-block' },
      { label_en: 'Surendranagar district', slug: null },
      { label_en: 'Gujarat', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  billing: {
    slug: 'billing',
    label_en: 'Billing',
    layer: 'locality',
    one_liner_en:
      'High-altitude paragliding launch site above Bir, Baijnath tehsil, Himachal Pradesh.',
    description_en:
      'A remote village at the Bir paragliding site’s launch point, with only a handful of permanent residents. Tourist and pilot traffic during the season vastly outweighs the village’s own civic footprint.',
    challenges_en: [
      'No scientific waste disposal for the launch-site tourist and pilot traffic',
      'Access road from Bir narrow, unlit, and exposed to landslide risk',
      'No permanent civic infrastructure to match the seasonal population swing',
    ],
    breadcrumb_en: [
      { label_en: 'Bir', slug: 'bir' },
      { label_en: 'Kangra district', slug: null },
      { label_en: 'Himachal Pradesh', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  pynursla: {
    slug: 'pynursla',
    label_en: 'Pynursla',
    layer: 'area_cluster',
    one_liner_en: 'C&RD block in East Khasi Hills, Meghalaya, holding Mawlynnong.',
    description_en:
      'A rural development block on the Meghalaya plateau bordering Bangladesh, governing Mawlynnong and the surrounding Khasi villages under a mix of block administration and traditional Khasi governance.',
    challenges_en: [
      'Block-level road connectivity to border villages weak, especially in monsoon',
      'Healthcare access thin outside the block’s few larger villages',
      'Waste and sanitation standards uneven beyond Mawlynnong’s well-known model',
    ],
    breadcrumb_en: [
      { label_en: 'East Khasi Hills', slug: 'east-khasi-hills' },
      { label_en: 'Meghalaya', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  kohima: {
    slug: 'kohima',
    label_en: 'Kohima',
    layer: 'city',
    one_liner_en: 'Capital of Nagaland and site of the WWII Battle of Kohima; Kohima district.',
    description_en:
      'A hill capital of around 1.15 lakh built on steep Naga Hills terrain. Angami Naga customary governance runs alongside the state administration; the city’s seismic zone and landslide-prone slopes shape every infrastructure decision.',
    challenges_en: [
      'Landslide risk on the city’s steep residential slopes, worse every monsoon',
      'Seismic-zone-5 building stock ageing without retrofitting',
      'Solid waste collection stretched thin across the city’s hill-terrace layout',
    ],
    breadcrumb_en: [
      { label_en: 'Kohima District', slug: 'kohima-district' },
      { label_en: 'Nagaland', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  khonoma: {
    slug: 'khonoma',
    label_en: 'Khonoma',
    layer: 'locality',
    one_liner_en: 'India’s first green village; Angami Naga village, Kohima district, Nagaland.',
    description_en:
      'A village of around 3,000 known for banning hunting and logging decades ago and running its own community forest conservation programme. Terrace agriculture and forest produce anchor the local economy alongside a growing eco-tourism trade.',
    challenges_en: [
      'Eco-tourism growth beginning to strain the village’s self-managed conservation systems',
      'Healthcare access limited to periodic outreach camps, no permanent facility',
      'Youth out-migration for work thinning the community-forestry workforce',
    ],
    breadcrumb_en: [
      { label_en: 'Kohima District', slug: 'kohima-district' },
      { label_en: 'Nagaland', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  mawlynnong: {
    slug: 'mawlynnong',
    label_en: 'Mawlynnong',
    layer: 'locality',
    one_liner_en: 'Asia’s cleanest village; Khasi village on the Bangladesh border, Meghalaya.',
    description_en:
      'A village of under 1,000 residents that has run a community-enforced cleanliness programme for decades, drawing domestic and international tourism. The living-root bridges nearby and the village’s Swachh Bharat profile make it a reference point for community-led sanitation.',
    challenges_en: [
      'Tourist footfall growing faster than the village’s waste-management capacity',
      'Healthcare access requires travel to Pynursla or Shillong for anything beyond first aid',
      'Youth livelihoods narrowing to tourism, with agriculture and forest produce declining',
    ],
    breadcrumb_en: [
      { label_en: 'Pynursla', slug: 'pynursla' },
      { label_en: 'East Khasi Hills', slug: 'east-khasi-hills' },
      { label_en: 'Meghalaya', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  koramangala: {
    slug: 'koramangala',
    label_en: 'Koramangala',
    layer: 'locality',
    one_liner_en:
      'High-density mixed-use ward in Bengaluru, Karnataka; startup and residential hub.',
    description_en:
      'A dense residential-commercial ward long known as Bengaluru’s startup neighbourhood. High-rise residential blocks, legacy bungalows, and a dense F&B / office corridor share the same storm drains and road network built for a much smaller population.',
    challenges_en: [
      'Storm-drain overflow flooding low-lying blocks in almost every heavy monsoon spell',
      'Parking and traffic congestion around the ward’s commercial corridors',
      'Solid waste segregation compliance uneven between residential and commercial establishments',
    ],
    breadcrumb_en: [
      { label_en: 'Bengaluru', slug: 'bengaluru' },
      { label_en: 'Bengaluru Urban', slug: 'bengaluru-urban' },
      { label_en: 'Karnataka', slug: null },
      { label_en: 'India', slug: null },
    ],
  },

  aundh: {
    slug: 'aundh',
    label_en: 'Aundh',
    layer: 'locality',
    one_liner_en: 'Residential and IT-adjacent ward in Pune, Maharashtra.',
    description_en:
      'A mixed residential ward on Pune’s northwest side, spanning older housing societies and newer IT-adjacent development. Sits close to the Baner–Sus growth corridor, absorbing much of the traffic and construction pressure from that expansion.',
    challenges_en: [
      'Traffic congestion from the adjoining Baner–Sus IT corridor spilling into residential lanes',
      'Construction dust and debris from ongoing high-rise development',
      'Stormwater drainage under strain as paved surface area expands faster than the network',
    ],
    breadcrumb_en: [
      { label_en: 'Pune', slug: 'pune-city' },
      { label_en: 'Pune district', slug: 'pune' },
      { label_en: 'Maharashtra', slug: null },
      { label_en: 'India', slug: null },
    ],
  },
};

export function getLocalityContent(slug: string): LocalityContent | null {
  return (LOCALITY_CONTENT as Record<string, LocalityContent | undefined>)[slug] ?? null;
}

export const CURATED_LOCALITY_SLUGS: readonly string[] = Object.keys(LOCALITY_CONTENT).sort();
