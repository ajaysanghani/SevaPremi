// SevaYatra — coming-soon taxonomy.
//
// 8 editorial categories × ~15 yatras each ≈ 120 curated civic journeys
// where the trip is the learning: volunteer travel, immersions,
// fellowships, retreats, and impact tourism. Source of truth for the
// /seva-yatra surface until the real CMS/DB ships.
//
// Mirrors apps/web/lib/learn-and-grow/taxonomy.ts and the
// apps/web/lib/tag-content.ts editorial-content pattern: English copy
// lives in a typed TS module rather than the i18n catalog so the
// catalog stays small and translatable while editorial keeps full
// control of the wording.

export type YatraTopic = {
  /** kebab-case stable id; never displayed. */
  slug: string;
  /** Short label shown as a chip. */
  label_en: string;
};

export type YatraCategory = {
  /** kebab-case stable id; URL fragment when we deep-link in P3. */
  slug: string;
  /** Headline shown above the yatra grid. */
  label_en: string;
  /** 1-sentence framing under the headline. */
  blurb_en: string;
  /** ~15 yatra chips. */
  topics: readonly YatraTopic[];
};

export const SEVA_YATRA_CATEGORIES: readonly YatraCategory[] = [
  {
    slug: 'volunteer-travel',
    label_en: 'Volunteer Travel',
    blurb_en:
      'Roll up your sleeves on the road — hands-on stints where the destination genuinely needs the work you bring.',
    topics: [
      { slug: 'skill-based-volunteering', label_en: 'Skill-based volunteering trips' },
      { slug: 'build-with-locals', label_en: 'Build-with-locals (homes, schools)' },
      { slug: 'reforestation-expeditions', label_en: 'Reforestation expeditions' },
      { slug: 'river-cleanup-yatras', label_en: 'River cleanup yatras' },
      { slug: 'wildlife-conservation-stints', label_en: 'Wildlife conservation stints' },
      { slug: 'disaster-response-volunteering', label_en: 'Disaster-response volunteering' },
      { slug: 'medical-camp-volunteering', label_en: 'Medical camp volunteering' },
      { slug: 'teaching-in-villages', label_en: 'Teaching in village schools' },
      { slug: 'tech-for-village-programmes', label_en: 'Tech-for-village programmes' },
      { slug: 'heritage-site-restoration', label_en: 'Heritage-site restoration' },
      { slug: 'anganwadi-support-stays', label_en: 'Anganwadi support stays' },
      { slug: 'asha-shadowing-weeks', label_en: 'ASHA shadowing weeks' },
      { slug: 'tribal-area-volunteer-rotations', label_en: 'Tribal-area volunteer rotations' },
      { slug: 'coastal-cleanup-trips', label_en: 'Coastal cleanup trips' },
      { slug: 'animal-shelter-weeks', label_en: 'Animal-shelter weeks' },
      { slug: 'library-building-drives', label_en: 'Library-building drives' },
      { slug: 'sanitation-projects', label_en: 'Sanitation project journeys' },
      { slug: 'disability-inclusive-volunteering', label_en: 'Disability-inclusive volunteering' },
    ],
  },
  {
    slug: 'rural-immersion',
    label_en: 'Rural Immersion',
    blurb_en:
      'Spend real time inside a village, hamlet or pastoral life — learn the rhythm before you try to change it.',
    topics: [
      { slug: 'live-with-a-farmer-weeks', label_en: 'Live-with-a-farmer weeks' },
      { slug: 'village-stay-programmes', label_en: 'Village stay programmes' },
      { slug: 'handicraft-apprenticeships', label_en: 'Traditional handicraft apprenticeships' },
      { slug: 'indigenous-community-visits', label_en: 'Indigenous community visits' },
      { slug: 'pastoral-nomad-journeys', label_en: 'Pastoral nomad journeys' },
      { slug: 'tribal-hamlet-immersions', label_en: 'Tribal hamlet immersions' },
      { slug: 'fishing-village-stays', label_en: 'Riverside fishing-village stays' },
      { slug: 'hilltop-hamlet-treks', label_en: 'Hilltop hamlet treks' },
      { slug: 'salt-pan-worker-stays', label_en: 'Salt-pan worker stays' },
      { slug: 'weaver-cluster-stays', label_en: 'Weaver-cluster stays' },
      { slug: 'potter-village-visits', label_en: 'Potter-village visits' },
      { slug: 'beekeeper-homestays', label_en: 'Beekeeper homestays' },
      { slug: 'millet-farmer-cycles', label_en: 'Millet-farmer cycles' },
      { slug: 'goat-rearing-immersions', label_en: 'Goat-rearing immersions' },
      { slug: 'forest-dweller-seasons', label_en: 'Forest-dweller seasons' },
    ],
  },
  {
    slug: 'fellowship-programs',
    label_en: 'Fellowship Programs',
    blurb_en:
      'Multi-month placements where you join a frontline organisation full-time — the deepest commitment a yatra can ask of you.',
    topics: [
      { slug: 'rural-leadership-fellowships', label_en: 'Rural-leadership fellowships' },
      { slug: 'teach-for-india-style', label_en: 'Teach-in-low-income-school fellowships' },
      { slug: 'rural-development-fellowships', label_en: 'Rural-development fellowships' },
      { slug: 'public-health-fellowships', label_en: 'Public-health fellowships' },
      { slug: 'journalism-fellowships', label_en: 'Journalism fellowships' },
      { slug: 'civic-tech-fellowships', label_en: 'Civic-tech fellowships' },
      { slug: 'sustainability-fellowships', label_en: 'Sustainability fellowships' },
      { slug: 'arts-residency-fellowships', label_en: 'Arts-residency fellowships' },
      { slug: 'climate-action-fellowships', label_en: 'Climate-action fellowships' },
      { slug: 'legal-aid-fellowships', label_en: 'Legal-aid fellowships' },
      { slug: 'mental-health-field-fellowships', label_en: 'Mental-health field fellowships' },
      { slug: 'anganwadi-strengthening', label_en: 'Anganwadi-strengthening fellowships' },
      { slug: 'panchayat-shadow', label_en: 'Panchayat-shadow fellowships' },
      { slug: 'farmer-extension-fellowships', label_en: 'Farmer-extension fellowships' },
      { slug: 'disability-justice-fellowships', label_en: 'Disability-justice fellowships' },
      { slug: 'tribal-rights-fellowships', label_en: 'Tribal-rights fellowships' },
    ],
  },
  {
    slug: 'learning-journeys',
    label_en: 'Learning Journeys',
    blurb_en:
      'Trips designed first as classrooms — go to a place because that place is the teacher.',
    topics: [
      { slug: 'permaculture-learning-farms', label_en: 'Permaculture learning farms' },
      { slug: 'natural-building-schools', label_en: 'Natural-building schools' },
      { slug: 'yoga-and-breathwork-ashrams', label_en: 'Yoga & breathwork ashrams' },
      { slug: 'vipassana-centres', label_en: 'Vipassana centres' },
      { slug: 'sufi-music-gharanas', label_en: 'Sufi-music gharanas' },
      { slug: 'folk-art-apprenticeships', label_en: 'Folk-art apprenticeships' },
      { slug: 'vedic-mathematics-circuits', label_en: 'Vedic-mathematics circuits' },
      { slug: 'buddhist-monasteries', label_en: 'Buddhist monasteries' },
      { slug: 'sikh-langar-service', label_en: 'Sikh langar service' },
      { slug: 'jain-ahimsa-pilgrimages', label_en: 'Jain ahimsa pilgrimages' },
      { slug: 'heritage-architecture-tours', label_en: 'Heritage-architecture tours' },
      { slug: 'bhakti-poetry-circuits', label_en: 'Bhakti-poetry circuits' },
      { slug: 'tribal-music-journeys', label_en: 'Tribal-music journeys' },
      { slug: 'astronomy-observatory-visits', label_en: 'Astronomy / observatory visits' },
      { slug: 'sacred-geometry-workshops', label_en: 'Sacred-geometry workshops' },
    ],
  },
  {
    slug: 'impact-tourism',
    label_en: 'Impact Tourism',
    blurb_en:
      'Travel where your spend funds the place — local-economy stays, fair-trade trails, conservation hotels.',
    topics: [
      {
        slug: 'wildlife-sanctuary-stays',
        label_en: 'Wildlife-sanctuary stays funding conservation',
      },
      { slug: 'eco-resort-ngo-partnerships', label_en: 'Eco-resort + NGO partnerships' },
      { slug: 'plastic-neutral-circuits', label_en: 'Plastic-neutral travel circuits' },
      { slug: 'carbon-offset-itineraries', label_en: 'Carbon-offset itineraries' },
      { slug: 'local-economy-certified-hotels', label_en: 'Local-economy-certified hotels' },
      { slug: 'fair-trade-craft-tours', label_en: 'Fair-trade craft tour circuits' },
      { slug: 'slow-travel-rail-journeys', label_en: 'Slow-travel rail journeys' },
      { slug: 'cycling-expeditions-for-causes', label_en: 'Cycling expeditions for causes' },
      { slug: 'plogging-trails', label_en: 'Plogging trails' },
      { slug: 'solar-powered-camp-stays', label_en: 'Solar-powered camp stays' },
      { slug: 'women-run-homestay-routes', label_en: 'Women-run homestay routes' },
      { slug: 'adivasi-owned-tourism', label_en: 'Adivasi-owned tourism' },
      { slug: 'conscious-cuisine-trails', label_en: 'Conscious-cuisine food trails' },
      { slug: 'heritage-walks-funding-monuments', label_en: 'Heritage walks funding monuments' },
      { slug: 'mangrove-coastal-tourism', label_en: 'Coastal mangrove tourism' },
    ],
  },
  {
    slug: 'community-stays',
    label_en: 'Community Stays',
    blurb_en:
      'Curated homestays inside intentional communities and SevaPremi pilot regions — sleep where the work is happening.',
    topics: [
      { slug: 'auroville-residencies', label_en: 'Auroville residencies' },
      { slug: 'tiruvannamalai-sadhana', label_en: 'Tiruvannamalai sadhana stays' },
      { slug: 'dharamshala-monastery', label_en: 'Dharamshala monastery stays' },
      { slug: 'bir-paragliding-village', label_en: 'Bir paragliding-village stays' },
      { slug: 'patdi-salt-flat-homestays', label_en: 'Patdi salt-flat homestays' },
      { slug: 'hampi-heritage-stays', label_en: 'Hampi heritage stays' },
      { slug: 'spiti-monastic-homestays', label_en: 'Spiti monastic homestays' },
      { slug: 'sundarbans-village-floats', label_en: 'Sundarbans village floats' },
      { slug: 'kutch-artisan-villages', label_en: 'Kutch artisan villages' },
      { slug: 'ladakhi-village-circuits', label_en: 'Ladakhi village circuits' },
      { slug: 'bastar-tribal-hamlets', label_en: 'Bastar tribal hamlets' },
      { slug: 'coorg-coffee-estate-stays', label_en: 'Coorg coffee-estate stays' },
      { slug: 'konkan-koli-village-stays', label_en: 'Konkan koli-village stays' },
      { slug: 'sikkim-home-temple-stays', label_en: 'Sikkim home-temple stays' },
      { slug: 'meghalaya-living-root-villages', label_en: 'Meghalaya living-root-bridge villages' },
    ],
  },
  {
    slug: 'youth-camps',
    label_en: 'Youth Camps',
    blurb_en:
      'For school and college years — shorter formats, peer cohorts, skill + leadership focus.',
    topics: [
      { slug: 'adventure-leadership-camps', label_en: 'Adventure-leadership camps' },
      { slug: 'climate-action-youth-camps', label_en: 'Climate-action youth camps' },
      { slug: 'civic-leadership-bootcamps', label_en: 'Civic-leadership bootcamps' },
      { slug: 'coding-camps-for-villages', label_en: 'Coding camps for villages' },
      { slug: 'maker-space-youth-weeks', label_en: 'Maker-space youth weeks' },
      { slug: 'marine-biology-camps', label_en: 'Marine-biology summer camps' },
      { slug: 'forest-school-camps', label_en: 'Forest-school camps' },
      { slug: 'mountain-trekking-camps', label_en: 'Mountain-trekking camps' },
      { slug: 'folk-arts-immersion-camps', label_en: 'Folk-arts immersion camps' },
      { slug: 'sports-for-development-camps', label_en: 'Sports-for-development camps' },
      { slug: 'journalism-for-kids', label_en: 'Journalism for kids' },
      { slug: 'filmmaking-youth-camps', label_en: 'Filmmaking youth camps' },
      { slug: 'gandhian-study-circles', label_en: 'Gandhian study circles' },
      { slug: 'yoga-teacher-training-youth', label_en: 'Youth yoga teacher-training' },
      { slug: 'public-speaking-and-debate', label_en: 'Public-speaking & debate camps' },
    ],
  },
  {
    slug: 'nature-retreats',
    label_en: 'Nature Retreats',
    blurb_en:
      'Quiet, slower-paced yatras — reset in forests, on coasts, in deserts, under dark skies.',
    topics: [
      { slug: 'himalayan-silent-retreats', label_en: 'Himalayan silent retreats' },
      { slug: 'western-ghats-forest-retreats', label_en: 'Western Ghats forest retreats' },
      { slug: 'coastal-solo-retreats', label_en: 'Coastal solo retreats' },
      { slug: 'forest-bathing-weekends', label_en: 'Forest-bathing weekends' },
      { slug: 'desert-silence-camps', label_en: 'Desert-silence camps' },
      { slug: 'river-retreats', label_en: 'River retreats' },
      { slug: 'birding-silent-retreats', label_en: 'Birding silent retreats' },
      { slug: 'dark-sky-stargazing', label_en: 'Star-gazing dark-sky retreats' },
      { slug: 'herb-garden-healing', label_en: 'Healing herb-garden retreats' },
      { slug: 'tea-garden-meditation', label_en: 'Tea-garden meditation stays' },
      { slug: 'mountain-pilgrimage-retreats', label_en: 'Mountain-pilgrimage retreats' },
      { slug: 'hill-station-writing', label_en: 'Hill-station writing retreats' },
      { slug: 'photo-retreat-circuits', label_en: 'Photo-retreat circuits' },
      { slug: 'permaculture-immersion-retreats', label_en: 'Permaculture immersion retreats' },
      { slug: 'spiritual-nature-stays', label_en: 'Spiritual nature stays' },
    ],
  },
];

/**
 * Flat list of all yatra slugs — handy for unique-slug tests and (later)
 * for sitemap entries when yatras get their own pages.
 */
export function allYatraTopicSlugs(): string[] {
  return SEVA_YATRA_CATEGORIES.flatMap((c) => c.topics.map((t) => `${c.slug}/${t.slug}`));
}

/** Total yatra count — surfaced in the page header. */
export function yatraCount(): number {
  return SEVA_YATRA_CATEGORIES.reduce((acc, c) => acc + c.topics.length, 0);
}
