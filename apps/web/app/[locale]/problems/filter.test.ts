import { describe, it, expect } from 'vitest';
import {
  applyFilters,
  computeStatusCounts,
  resolveLocality,
  parseStatusList,
  parseTagList,
  type ProblemRow,
} from './filter';

// ── Fixture ────────────────────────────────────────────────────────────────────
// 15 problems chosen to exercise every filter axis:
//  - statuses: each of the 5 (reported, acknowledged, in_progress, resolved, archived)
//  - categories: water/waste/health/governance/education + 'other'
//  - tags: urban/rural/water/health/women/children/infra
//  - verify_count: 0..6 (for needs_verification cutoff)
//  - locality keywords: Auroville / Bir / Patdi in title/body/tags

const FIXTURE: ProblemRow[] = [
  {
    id: '01',
    slug: 'auroville-borewell',
    title: 'Borewell running dry near Auroville Visitors Centre',
    body: 'The shared borewell in the Visitors Centre cluster has dropped 18 feet since March.',
    category: 'water',
    severity: 4,
    status: 'reported',
    tags: ['water', 'rural'],
    verify_count: 1,
  },
  {
    id: '02',
    slug: 'bir-trail-litter',
    title: 'Litter along Bir paragliding trail',
    body: 'Tourist debris is accumulating on the take-off ridge above Bir.',
    category: 'waste',
    severity: 3,
    status: 'acknowledged',
    tags: ['tourism', 'rural'],
    verify_count: 2,
  },
  {
    id: '03',
    slug: 'patdi-anganwadi',
    title: 'Anganwadi staffing gap in Patdi Block',
    body: 'Two of five anganwadis in Patdi Block have been unstaffed for six weeks.',
    category: 'health',
    severity: 5,
    status: 'in_progress',
    tags: ['children', 'health', 'rural'],
    verify_count: 4,
  },
  {
    id: '04',
    slug: 'guwahati-flood',
    title: 'Storm drainage failing in central Guwahati',
    body: 'The Beltola drain hasn’t been desilted in two seasons.',
    category: 'water',
    severity: 5,
    status: 'reported',
    tags: ['urban', 'water', 'infra'],
    verify_count: 0,
  },
  {
    id: '05',
    slug: 'bangalore-streetlight',
    title: 'Streetlights out across BTM Layout',
    body: 'Two km stretch of MG Road is dark after sunset.',
    category: 'public_safety',
    severity: 3,
    status: 'reported',
    tags: ['urban', 'women', 'infra'],
    verify_count: 5,
  },
  {
    id: '06',
    slug: 'mumbai-school-roof',
    title: 'School roof leak in Govandi',
    body: 'Three classrooms unusable after monsoon damage.',
    category: 'education',
    severity: 4,
    status: 'resolved',
    tags: ['urban', 'children'],
    verify_count: 6,
  },
  {
    id: '07',
    slug: 'tiru-temple-waste',
    title: 'Festival waste piling up near Tiruvannamalai temple',
    body: 'Annual Karthigai Deepam pilgrimage waste isn’t being cleared.',
    category: 'waste',
    severity: 2,
    status: 'archived',
    tags: ['tourism', 'urban'],
    verify_count: 3,
  },
  {
    id: '08',
    slug: 'dharamshala-mental-health',
    title: 'No mental-health support in Dharamshala CHC',
    body: 'Nearest psychiatrist is in Kangra district hospital.',
    category: 'health',
    severity: 4,
    status: 'acknowledged',
    tags: ['health', 'rural'],
    verify_count: 2,
  },
  {
    id: '09',
    slug: 'meghalaya-road',
    title: 'Road washout in East Khasi Hills',
    body: 'Cherrapunji-Mawkdok stretch impassable for three weeks.',
    category: 'transport',
    severity: 5,
    status: 'in_progress',
    tags: ['rural', 'infra'],
    verify_count: 1,
  },
  {
    id: '10',
    slug: 'nagaland-water-tank',
    title: 'Village water tank cracked in Kohima district',
    body: 'Tank serves 80 households; replacement budget approved but stalled.',
    category: 'water',
    severity: 4,
    status: 'reported',
    tags: ['water', 'rural'],
    verify_count: 2,
  },
  {
    id: '11',
    slug: 'pune-bus-frequency',
    title: 'PMPML bus frequency collapsed on Route 158',
    body: 'Service from Katraj to Hadapsar has gone from 12 buses/day to 3.',
    category: 'transport',
    severity: 3,
    status: 'reported',
    tags: ['urban', 'infra'],
    verify_count: 0,
  },
  {
    id: '12',
    slug: 'air-quality-delhi',
    title: 'PM2.5 exceeding 400 in outer Delhi wards',
    body: 'Anand Vihar AQI breached 450 for the fifth straight day.',
    category: 'environment',
    severity: 5,
    status: 'acknowledged',
    tags: ['urban', 'air', 'health'],
    verify_count: 3,
  },
  {
    id: '13',
    slug: 'auroville-women-safety',
    title: 'Lighting gap on Auroville Bharat Nivas approach',
    body: 'Stretch between Bharat Nivas and Pour Tous is dark after 7pm.',
    category: 'women_safety',
    severity: 3,
    status: 'reported',
    tags: ['women', 'rural'],
    verify_count: 1,
  },
  {
    id: '14',
    slug: 'governance-rti-gap',
    title: 'RTI replies stalled in three Karnataka districts',
    body: 'Average response time exceeds statutory 30 days.',
    category: 'governance',
    severity: 2,
    status: 'reported',
    tags: ['gov-gap'],
    verify_count: 2,
  },
  {
    id: '15',
    slug: 'rural-school-toilets',
    title: 'Missing toilet blocks in rural primary schools',
    body: 'Survey across 40 schools finds 12 without functional girls’ toilets.',
    category: 'education',
    severity: 4,
    status: 'in_progress',
    tags: ['children', 'women', 'rural', 'education'],
    verify_count: 4,
  },
];

function ids(rows: ProblemRow[]): string[] {
  return rows.map((r) => r.id);
}

// ── parseStatusList / parseTagList ────────────────────────────────────────────

describe('parseStatusList', () => {
  it('returns [] for empty/undefined', () => {
    expect(parseStatusList(undefined)).toEqual([]);
    expect(parseStatusList('')).toEqual([]);
  });
  it('splits comma list', () => {
    expect(parseStatusList('reported,acknowledged')).toEqual(['reported', 'acknowledged']);
    expect(parseStatusList(' reported , in_progress ,')).toEqual(['reported', 'in_progress']);
  });
});

describe('parseTagList', () => {
  it('lower-cases and dedupes empties', () => {
    expect(parseTagList('Urban,Water')).toEqual(['urban', 'water']);
    expect(parseTagList('')).toEqual([]);
  });
});

// ── resolveLocality ───────────────────────────────────────────────────────────

describe('resolveLocality', () => {
  it('URL value wins over cookie', () => {
    expect(resolveLocality('Bir', 'Auroville')).toEqual({ value: 'Bir', source: 'url' });
  });
  it('empty URL clears even if cookie is set', () => {
    expect(resolveLocality('', 'Auroville')).toEqual({ value: '', source: 'none' });
  });
  it('absent URL falls back to cookie', () => {
    expect(resolveLocality(undefined, 'Auroville')).toEqual({
      value: 'Auroville',
      source: 'cookie',
    });
  });
  it('cookie of "All India" is treated as no filter', () => {
    expect(resolveLocality(undefined, 'All India')).toEqual({ value: '', source: 'none' });
  });
  it('absent URL + absent cookie → none', () => {
    expect(resolveLocality(undefined, null)).toEqual({ value: '', source: 'none' });
    expect(resolveLocality(undefined, undefined)).toEqual({ value: '', source: 'none' });
  });
});

// ── applyFilters ──────────────────────────────────────────────────────────────

describe('applyFilters — single axis', () => {
  it('no filters returns all', () => {
    expect(applyFilters(FIXTURE, {})).toHaveLength(15);
  });

  it('category=water', () => {
    expect(ids(applyFilters(FIXTURE, { category: 'water' }))).toMatchInlineSnapshot(`
      [
        "01",
        "04",
        "10",
      ]
    `);
  });

  it('status=reported,acknowledged', () => {
    expect(ids(applyFilters(FIXTURE, { status: 'reported,acknowledged' }))).toMatchInlineSnapshot(`
      [
        "01",
        "02",
        "04",
        "05",
        "08",
        "10",
        "11",
        "12",
        "13",
        "14",
      ]
    `);
  });

  it('needs_verification=1 (verify_count < 3 AND status ∉ resolved/archived)', () => {
    expect(ids(applyFilters(FIXTURE, { needs_verification: '1' }))).toMatchInlineSnapshot(`
      [
        "01",
        "02",
        "04",
        "08",
        "09",
        "10",
        "11",
        "13",
        "14",
      ]
    `);
  });

  it('q=garbage matches nothing in this fixture', () => {
    expect(applyFilters(FIXTURE, { q: 'garbage' })).toHaveLength(0);
  });

  it('q=waste matches title+body substrings', () => {
    expect(ids(applyFilters(FIXTURE, { q: 'waste' }))).toMatchInlineSnapshot(`
      [
        "07",
      ]
    `);
  });

  it('tag=urban (single)', () => {
    expect(ids(applyFilters(FIXTURE, { tag: 'urban' }))).toMatchInlineSnapshot(`
      [
        "04",
        "05",
        "06",
        "07",
        "11",
        "12",
      ]
    `);
  });

  it('tag=urban,water (multi — AND semantics)', () => {
    expect(ids(applyFilters(FIXTURE, { tag: 'urban,water' }))).toMatchInlineSnapshot(`
      [
        "04",
      ]
    `);
  });

  it('tag=women,children (multi)', () => {
    expect(ids(applyFilters(FIXTURE, { tag: 'women,children' }))).toMatchInlineSnapshot(`
      [
        "15",
      ]
    `);
  });
});

describe('applyFilters — locality (URL or cookie-resolved)', () => {
  it('locality=Auroville (URL)', () => {
    const { value } = resolveLocality('Auroville', null);
    expect(ids(applyFilters(FIXTURE, { locality: 'Auroville' }, value))).toMatchInlineSnapshot(`
      [
        "01",
        "13",
      ]
    `);
  });

  it('locality=Bir (URL)', () => {
    const { value } = resolveLocality('Bir', null);
    expect(ids(applyFilters(FIXTURE, { locality: 'Bir' }, value))).toMatchInlineSnapshot(`
      [
        "02",
      ]
    `);
  });

  it('locality= (empty URL, cookie ignored)', () => {
    const { value, source } = resolveLocality('', 'Auroville');
    expect(source).toBe('none');
    expect(applyFilters(FIXTURE, { locality: '' }, value)).toHaveLength(15);
  });

  it('locality absent + cookie=Auroville (cookie applies)', () => {
    const { value, source } = resolveLocality(undefined, 'Auroville');
    expect(source).toBe('cookie');
    expect(ids(applyFilters(FIXTURE, {}, value))).toMatchInlineSnapshot(`
      [
        "01",
        "13",
      ]
    `);
  });

  it('locality absent + cookie="All India" → no filter', () => {
    const { value, source } = resolveLocality(undefined, 'All India');
    expect(source).toBe('none');
    expect(applyFilters(FIXTURE, {}, value)).toHaveLength(15);
  });
});

describe('applyFilters — combined', () => {
  it('q=garbage & locality=Auroville matches nothing', () => {
    const { value } = resolveLocality('Auroville', null);
    expect(applyFilters(FIXTURE, { q: 'garbage', locality: 'Auroville' }, value)).toHaveLength(0);
  });

  it('category=water + needs_verification=1', () => {
    expect(ids(applyFilters(FIXTURE, { category: 'water', needs_verification: '1' })))
      .toMatchInlineSnapshot(`
      [
        "01",
        "04",
        "10",
      ]
    `);
  });
});

// ── computeStatusCounts ───────────────────────────────────────────────────────

describe('computeStatusCounts', () => {
  it('unfiltered counts', () => {
    expect(computeStatusCounts(FIXTURE)).toMatchInlineSnapshot(`
      {
        "acknowledged": 3,
        "archived": 1,
        "in_progress": 3,
        "reported": 7,
        "resolved": 1,
      }
    `);
  });

  it('counts reflect filtered subset when called against filtered rows', () => {
    const filtered = applyFilters(FIXTURE, { category: 'water' });
    expect(computeStatusCounts(filtered)).toMatchInlineSnapshot(`
      {
        "reported": 3,
      }
    `);
  });
});
