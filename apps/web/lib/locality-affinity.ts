import type { Archetype } from '@sevapremi/validators';

// "Recommend by location kind" engine input (P4.1.1 plan §6). Keyed on the
// 15 archetypes from packages/validators/src/location-classification.ts.
// Mirrors lib/cta/registry.ts's plain hardcoded-slug style — no data
// fetching here, no import from packages/db/src/seed (apps/web stays
// DB-free per CLAUDE.md's architecture boundaries). Slugs are cross-checked
// against the real category/tag catalog in locality-affinity.test.ts.
//
// Consumers (wired in P4.2, registry ships now): problem-entry "common
// problems here" (archetype-aware extension of the P4.1 rank-adjacency
// catalogue), locality hub coaching copy, directory default facets.

export type LocalityAffinity = {
  // Problem categories most relevant to this kind of place.
  categorySlugs: string[];
  // Starter tags for problem entry / directory defaults.
  tagSlugs: string[];
};

export const LOCALITY_AFFINITY: Record<Archetype, LocalityAffinity> = {
  'metro-megacity': {
    categorySlugs: ['infrastructure', 'waste-environment', 'housing-land'],
    tagSlugs: ['traffic-chaos', 'waterlogging', 'garbage-not-collected'],
  },
  'it-education-metro': {
    categorySlugs: ['infrastructure', 'education', 'livelihood'],
    tagSlugs: ['traffic-chaos', 'no-digital-access', 'unemployment'],
  },
  'gateway-metro': {
    categorySlugs: ['infrastructure', 'water-sanitation', 'governance'],
    tagSlugs: ['waterlogging', 'flood-damage', 'document-delay'],
  },
  'heritage-trade-city': {
    categorySlugs: ['infrastructure', 'livelihood', 'waste-environment'],
    tagSlugs: ['traffic-chaos', 'msme-closure', 'air-pollution'],
  },
  'temple-town': {
    categorySlugs: ['waste-environment', 'infrastructure', 'livelihood'],
    tagSlugs: ['tourist-waste', 'parking-chaos-peak-season', 'water-shortage-tourist-season'],
  },
  'hill-station-town': {
    categorySlugs: ['waste-environment', 'infrastructure', 'disaster-emergency'],
    tagSlugs: ['tourist-waste', 'landslide', 'water-shortage-tourist-season'],
  },
  'hill-capital-city': {
    categorySlugs: ['infrastructure', 'governance', 'disaster-emergency'],
    tagSlugs: ['landslide', 'traffic-chaos', 'document-delay'],
  },
  'adventure-tourism-village': {
    categorySlugs: ['disaster-emergency', 'waste-environment', 'livelihood'],
    tagSlugs: ['trek-safety', 'homestay-regulation', 'landslide'],
  },
  'intentional-township': {
    categorySlugs: ['education', 'waste-environment', 'livelihood'],
    tagSlugs: ['tourist-waste', 'noise-pollution-tourism', 'water-shortage-tourist-season'],
  },
  'tribal-heritage-village': {
    categorySlugs: ['agriculture', 'waste-environment', 'disaster-emergency'],
    tagSlugs: ['human-wildlife-conflict', 'forest-rights-claim', 'spring-drying'],
  },
  'himalayan-farm-village': {
    categorySlugs: ['agriculture', 'water-sanitation', 'infrastructure', 'disaster-emergency'],
    tagSlugs: [
      'spring-drying',
      'monsoon-road-cutoff',
      'fodder-shortage',
      'human-wildlife-conflict',
    ],
  },
  'salt-pan-settlement': {
    categorySlugs: ['livelihood', 'health-safety', 'disaster-emergency'],
    tagSlugs: ['salt-worker-safety', 'brine-contamination', 'drought-relief-delay'],
  },
  'metro-suburb': {
    categorySlugs: ['infrastructure', 'waste-environment', 'housing-land'],
    tagSlugs: ['traffic-chaos', 'garbage-not-collected', 'streetlight-broken'],
  },
  'peri-urban-town': {
    categorySlugs: ['infrastructure', 'housing-land', 'water-sanitation'],
    tagSlugs: ['encroachment', 'no-affordable-housing', 'waterlogging'],
  },
  'remote-hamlet': {
    categorySlugs: ['infrastructure', 'health-safety', 'agriculture'],
    tagSlugs: ['no-mobile-network', 'erratic-power-rural', 'healthcare-access-remote'],
  },
};
