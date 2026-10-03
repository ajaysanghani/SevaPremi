import { describe, it, expect } from 'vitest';
import {
  POPULATION_BAND_VALUES,
  ECONOMY_VALUES,
  TERRAIN_VALUES,
  DESIGNATION_VALUES,
  CLIMATE_RISK_VALUES,
  ARCHETYPE_VALUES,
  SENSITIVE_DESIGNATIONS,
  isSensitiveDesignation,
  populationBand,
  economy,
  terrain,
  designation,
  climateRisk,
  archetype,
  LocalityClassificationV1Schema,
  bandFromEstimate,
  urbanRural,
  settlementScale,
  classificationFor,
  SETTLEMENT_SCALES,
  SETTLEMENT_SCALE_RANGES,
  SETTLEMENT_SCALE_SLUGS,
} from './location-classification';

describe('dimension value snapshots', () => {
  it('population_band — exactly the 6 bands, verbatim order', () => {
    expect(POPULATION_BAND_VALUES).toMatchInlineSnapshot(`
      [
        "under-1k",
        "1k-10k",
        "10k-1l",
        "1l-10l",
        "10l-1cr",
        "1cr-plus",
      ]
    `);
  });

  it('settlement_scale — exactly the 5 public bands, largest first', () => {
    expect(SETTLEMENT_SCALES).toMatchInlineSnapshot(`
      [
        "Mega City",
        "Large City",
        "Small City",
        "Town",
        "Village",
      ]
    `);
  });

  it('every settlement scale carries a population range and a slug', () => {
    for (const scale of SETTLEMENT_SCALES) {
      expect(SETTLEMENT_SCALE_RANGES[scale]).toBeTruthy();
      expect(SETTLEMENT_SCALE_SLUGS[scale]).toMatch(/^[a-z-]+$/);
    }
  });

  it('economies — exactly 15 values', () => {
    expect(ECONOMY_VALUES).toHaveLength(15);
    expect(ECONOMY_VALUES).toMatchInlineSnapshot(`
      [
        "agriculture",
        "dairy-livestock",
        "fisheries",
        "forestry-forest-produce",
        "mining-quarrying",
        "salt-production",
        "manufacturing",
        "handicrafts-artisan",
        "trade-commerce",
        "services",
        "it-technology",
        "tourism",
        "pilgrimage-spiritual",
        "education",
        "government-administration",
      ]
    `);
  });

  it('terrain — exactly 10 values', () => {
    expect(TERRAIN_VALUES).toHaveLength(10);
    expect(TERRAIN_VALUES).toMatchInlineSnapshot(`
      [
        "himalayan-mountain",
        "hill",
        "plateau",
        "plains",
        "coastal",
        "desert-arid",
        "salt-marsh-rann",
        "forest",
        "riverine-wetland",
        "island",
      ]
    `);
  });

  it('designations — exactly 12 values', () => {
    expect(DESIGNATION_VALUES).toHaveLength(12);
    expect(DESIGNATION_VALUES).toMatchInlineSnapshot(`
      [
        "aspirational-district",
        "smart-city",
        "amrut-city",
        "heritage-city",
        "hill-station",
        "pilgrimage-centre",
        "tribal-scheduled-area",
        "sixth-schedule-area",
        "border-area",
        "eco-sensitive-zone",
        "cantonment",
        "intentional-community",
      ]
    `);
  });

  it('climate_risks — exactly 7 values', () => {
    expect(CLIMATE_RISK_VALUES).toHaveLength(7);
    expect(CLIMATE_RISK_VALUES).toMatchInlineSnapshot(`
      [
        "flood-prone",
        "drought-prone",
        "cyclone-prone",
        "landslide-prone",
        "seismic-zone-4-5",
        "heatwave-prone",
        "water-stressed",
      ]
    `);
  });

  it('archetypes — exactly 15 values', () => {
    expect(ARCHETYPE_VALUES).toHaveLength(15);
    expect(ARCHETYPE_VALUES).toMatchInlineSnapshot(`
      [
        "metro-megacity",
        "it-education-metro",
        "gateway-metro",
        "heritage-trade-city",
        "temple-town",
        "hill-station-town",
        "hill-capital-city",
        "adventure-tourism-village",
        "intentional-township",
        "tribal-heritage-village",
        "himalayan-farm-village",
        "salt-pan-settlement",
        "metro-suburb",
        "peri-urban-town",
        "remote-hamlet",
      ]
    `);
  });
});

describe('sensitive designation flags', () => {
  it('flags exactly tribal-scheduled-area and sixth-schedule-area', () => {
    expect(SENSITIVE_DESIGNATIONS.sort()).toEqual(
      ['tribal-scheduled-area', 'sixth-schedule-area'].sort(),
    );
  });

  it('isSensitiveDesignation matches SENSITIVE_DESIGNATIONS', () => {
    for (const value of DESIGNATION_VALUES) {
      expect(isSensitiveDesignation(value)).toBe(SENSITIVE_DESIGNATIONS.includes(value));
    }
  });

  it('no other dimension type carries a sensitive flag concept', () => {
    // designation is the only dimension where `sensitive` is ever set to true.
    expect(SENSITIVE_DESIGNATIONS.length).toBeGreaterThan(0);
    expect(SENSITIVE_DESIGNATIONS.length).toBeLessThan(DESIGNATION_VALUES.length);
  });
});

describe('unknown-value rejection', () => {
  it('rejects unknown values for every enum', () => {
    expect(populationBand.safeParse('tier-1').success).toBe(false);
    expect(economy.safeParse('space-mining').success).toBe(false);
    expect(terrain.safeParse('underwater').success).toBe(false);
    expect(designation.safeParse('capital-of-india').success).toBe(false);
    expect(climateRisk.safeParse('meteor-strike').success).toBe(false);
    expect(archetype.safeParse('space-colony').success).toBe(false);
  });

  it('accepts every declared value for every enum', () => {
    for (const value of POPULATION_BAND_VALUES)
      expect(populationBand.safeParse(value).success).toBe(true);
    for (const value of ECONOMY_VALUES) expect(economy.safeParse(value).success).toBe(true);
    for (const value of TERRAIN_VALUES) expect(terrain.safeParse(value).success).toBe(true);
    for (const value of DESIGNATION_VALUES) expect(designation.safeParse(value).success).toBe(true);
    for (const value of CLIMATE_RISK_VALUES)
      expect(climateRisk.safeParse(value).success).toBe(true);
    for (const value of ARCHETYPE_VALUES) expect(archetype.safeParse(value).success).toBe(true);
  });
});

describe('LocalityClassificationV1Schema', () => {
  it('parses the plan §4 example verbatim', () => {
    const result = LocalityClassificationV1Schema.safeParse({
      v: 1,
      population_band: '1l-10l',
      population_estimate: 145000,
      population_year: 2011,
      economies: ['pilgrimage-spiritual', 'trade-commerce', 'agriculture'],
      terrain: 'plains',
      designations: ['pilgrimage-centre'],
      climate_risks: ['drought-prone'],
      economy_note: 'Girivalam pilgrim economy',
      classified_by: 'seed',
      classified_at: '2026-07-03',
    });
    expect(result.success).toBe(true);
  });

  it('parses a minimal light classification (band + archetype-only pattern)', () => {
    const result = LocalityClassificationV1Schema.safeParse({ v: 1 });
    expect(result.success).toBe(true);
  });

  it('rejects a wrong version literal', () => {
    expect(LocalityClassificationV1Schema.safeParse({ v: 2 }).success).toBe(false);
  });

  it('rejects economies arrays longer than 3', () => {
    const result = LocalityClassificationV1Schema.safeParse({
      v: 1,
      economies: ['agriculture', 'tourism', 'services', 'education'],
    });
    expect(result.success).toBe(false);
  });

  it('rejects unknown keys (strict)', () => {
    const result = LocalityClassificationV1Schema.safeParse({ v: 1, tier: 'tier-1' });
    expect(result.success).toBe(false);
  });

  it('rejects an unknown economy/terrain/designation/climate_risk value', () => {
    expect(
      LocalityClassificationV1Schema.safeParse({ v: 1, economies: ['space-mining'] }).success,
    ).toBe(false);
    expect(LocalityClassificationV1Schema.safeParse({ v: 1, terrain: 'underwater' }).success).toBe(
      false,
    );
    expect(
      LocalityClassificationV1Schema.safeParse({ v: 1, designations: ['not-real'] }).success,
    ).toBe(false);
    expect(
      LocalityClassificationV1Schema.safeParse({ v: 1, climate_risks: ['meteor-strike'] }).success,
    ).toBe(false);
  });

  it('defaults classified_by to seed', () => {
    const result = LocalityClassificationV1Schema.parse({ v: 1 });
    expect(result.classified_by).toBe('seed');
  });
});

describe('bandFromEstimate — half-open boundaries', () => {
  it('999 is under-1k, 1000 is 1k-10k', () => {
    expect(bandFromEstimate(999)).toBe('under-1k');
    expect(bandFromEstimate(1000)).toBe('1k-10k');
  });

  it('9999 is 1k-10k, 10000 is 10k-1l — the Village/Town line', () => {
    expect(bandFromEstimate(9999)).toBe('1k-10k');
    expect(bandFromEstimate(10000)).toBe('10k-1l');
  });

  it('99999 is 10k-1l, 100000 is 1l-10l — the Town/Small City line', () => {
    expect(bandFromEstimate(99999)).toBe('10k-1l');
    expect(bandFromEstimate(100000)).toBe('1l-10l');
  });

  it('999999 is 1l-10l, 1000000 is 10l-1cr — the Small/Large City line', () => {
    expect(bandFromEstimate(999999)).toBe('1l-10l');
    expect(bandFromEstimate(1000000)).toBe('10l-1cr');
  });

  it('9999999 is 10l-1cr, 10000000 is 1cr-plus — the Mega City line', () => {
    expect(bandFromEstimate(9999999)).toBe('10l-1cr');
    expect(bandFromEstimate(10000000)).toBe('1cr-plus');
  });

  it('0 is under-1k', () => {
    expect(bandFromEstimate(0)).toBe('under-1k');
  });

  it('throws on negative or non-finite input', () => {
    expect(() => bandFromEstimate(-1)).toThrow(RangeError);
    expect(() => bandFromEstimate(NaN)).toThrow(RangeError);
    expect(() => bandFromEstimate(Infinity)).toThrow(RangeError);
  });
});

describe('urbanRural', () => {
  it('classifies the urban set', () => {
    for (const layer of ['metro_city', 'city', 'town', 'suburb', 'ward', 'locality'] as const) {
      expect(urbanRural(layer)).toBe('urban');
    }
  });

  it('classifies the rural set', () => {
    for (const layer of ['village', 'hamlet', 'gram_panchayat'] as const) {
      expect(urbanRural(layer)).toBe('rural');
    }
  });

  it('classifies admin/other layers as mixed', () => {
    for (const layer of ['country', 'state', 'district', 'subdistrict', 'block'] as const) {
      expect(urbanRural(layer)).toBe('mixed');
    }
  });
});

describe('legacy population_band compat (P4.17 re-cut)', () => {
  // Rows written before the re-cut are live in localities.metadata right now.
  // Without the forward-map the strict enum rejects them, parseClassification
  // returns null, and the whole classification chip strip vanishes.
  const RETIRED = ['1k-5k', '5k-20k', '20k-1l', '10l-40l', '40l-plus'] as const;

  it('a stored classification carrying a retired band still parses', () => {
    for (const band of RETIRED) {
      const r = LocalityClassificationV1Schema.safeParse({ v: 1, population_band: band });
      expect(r.success, `${band} should forward-map, not reject`).toBe(true);
    }
  });

  it('forward-maps to the band containing the old lower bound (never inflating)', () => {
    const parse = (b: string) =>
      LocalityClassificationV1Schema.parse({ v: 1, population_band: b }).population_band;
    expect(parse('1k-5k')).toBe('1k-10k');
    expect(parse('20k-1l')).toBe('10k-1l');
    expect(parse('10l-40l')).toBe('10l-1cr');
    // The two genuinely ambiguous ones — both straddle a new boundary, so they
    // resolve downward rather than overstating a place's size.
    expect(parse('5k-20k')).toBe('1k-10k');
    expect(parse('40l-plus')).toBe('10l-1cr');
  });

  it('settlementScale never returns undefined for a retired band', () => {
    for (const band of RETIRED) {
      const scale = settlementScale('city', band as never);
      expect(SETTLEMENT_SCALES, `${band} produced "${scale}"`).toContain(scale);
    }
  });

  it('still rejects a value that was never a band', () => {
    expect(
      LocalityClassificationV1Schema.safeParse({ v: 1, population_band: 'tier-1' }).success,
    ).toBe(false);
  });
});

describe('settlementScale — population decides, layer only breaks a tie', () => {
  it('band alone determines the scale, whatever the layer says', () => {
    // A village row carrying a city-sized band is a data error, but the fold
    // must stay honest about the number rather than trusting the label.
    expect(settlementScale('village', '10l-1cr')).toBe('Large City');
    expect(settlementScale('metro_city', 'under-1k')).toBe('Village');
  });

  it('covers every band exactly once', () => {
    expect(settlementScale('city', '1cr-plus')).toBe('Mega City');
    expect(settlementScale('city', '10l-1cr')).toBe('Large City');
    expect(settlementScale('city', '1l-10l')).toBe('Small City');
    expect(settlementScale('town', '10k-1l')).toBe('Town');
    expect(settlementScale('village', '1k-10k')).toBe('Village');
    expect(settlementScale('village', 'under-1k')).toBe('Village');
  });

  it('falls back to the layer when no band is recorded', () => {
    expect(settlementScale('metro_city')).toBe('Large City');
    expect(settlementScale('city')).toBe('Small City');
    expect(settlementScale('town')).toBe('Town');
    expect(settlementScale('village')).toBe('Village');
    expect(settlementScale('hamlet')).toBe('Village');
  });

  it('falls back through urban/rural for non-settlement layers', () => {
    expect(settlementScale('suburb')).toBe('Town');
    expect(settlementScale('gram_panchayat')).toBe('Village');
  });

  it('never returns a value outside SETTLEMENT_SCALES', () => {
    for (const band of POPULATION_BAND_VALUES) {
      expect(SETTLEMENT_SCALES).toContain(settlementScale('city', band));
    }
  });
});

describe('classificationFor — path-walk contract', () => {
  it('returns the nearest classified entry (self-first)', () => {
    const classified = LocalityClassificationV1Schema.parse({ v: 1, terrain: 'plains' });
    const result = classificationFor([
      { localityId: 'self', classification: null },
      { localityId: 'parent', classification: classified },
      { localityId: 'grandparent', classification: null },
    ]);
    expect(result).toEqual({ localityId: 'parent', classification: classified });
  });

  it('prefers self over ancestors when self is classified', () => {
    const selfClassification = LocalityClassificationV1Schema.parse({ v: 1, terrain: 'hill' });
    const ancestorClassification = LocalityClassificationV1Schema.parse({
      v: 1,
      terrain: 'plains',
    });
    const result = classificationFor([
      { localityId: 'self', classification: selfClassification },
      { localityId: 'parent', classification: ancestorClassification },
    ]);
    expect(result?.localityId).toBe('self');
  });

  it('returns null when nothing in the chain is classified', () => {
    const result = classificationFor([
      { localityId: 'self', classification: null },
      { localityId: 'parent', classification: undefined },
    ]);
    expect(result).toBeNull();
  });

  it('returns null for an empty chain', () => {
    expect(classificationFor([])).toBeNull();
  });
});
