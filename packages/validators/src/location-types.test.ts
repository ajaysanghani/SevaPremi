import { describe, it, expect } from 'vitest';
import {
  LOCATION_TYPES,
  LOCATION_TYPE_VALUES,
  locationType,
  isLegacyLocationType,
  nonLegacyLocationTypesByClass,
  MEMBER_INSERTABLE_LOCATION_TYPES,
  memberInsertableLocationType,
  memberInsertableLocationTypesByClass,
} from './location-types';

describe('location-types (ADR 016)', () => {
  it('has exactly 23 values across 4 classes', () => {
    expect(LOCATION_TYPE_VALUES).toHaveLength(23);
    const classes = new Set(Object.values(LOCATION_TYPES).map((t) => t.class));
    expect(classes).toEqual(new Set(['administrative', 'local_body', 'settlement', 'subdivision']));
  });

  it('matches the exact taxonomy snapshot', () => {
    expect(LOCATION_TYPE_VALUES).toMatchInlineSnapshot(`
      [
        "country",
        "macro_region",
        "state",
        "union_territory",
        "division",
        "sub_region",
        "district",
        "subdistrict",
        "block",
        "municipal_corporation",
        "municipality",
        "nagar_panchayat",
        "gram_panchayat",
        "metro_city",
        "city",
        "town",
        "village",
        "suburb",
        "area_cluster",
        "ward",
        "locality",
        "neighbourhood",
        "hamlet",
      ]
    `);
  });

  it('every legacy-9 (ADR-001) value still validates', () => {
    const adr001Nine = [
      'neighbourhood',
      'locality',
      'area_cluster',
      'sub_region',
      'city',
      'district',
      'state',
      'macro_region',
      'country',
    ];
    for (const value of adr001Nine) {
      expect(locationType.safeParse(value).success).toBe(true);
    }
  });

  it('locationType rejects unknown values', () => {
    expect(locationType.safeParse('taluka').success).toBe(false);
    expect(locationType.safeParse('planet').success).toBe(false);
  });

  it('flags exactly the 4 legacy types', () => {
    const legacy = LOCATION_TYPE_VALUES.filter((v) => isLegacyLocationType(v));
    expect(legacy.sort()).toEqual(
      ['area_cluster', 'macro_region', 'neighbourhood', 'sub_region'].sort(),
    );
  });

  it('rank is unique within administrative subdistrict/block ordering (subdistrict before block)', () => {
    expect(LOCATION_TYPES.subdistrict.rank).toBeLessThan(LOCATION_TYPES.block.rank);
  });

  it('nonLegacyLocationTypesByClass covers all 19 non-legacy types across 4 groups', () => {
    const groups = nonLegacyLocationTypesByClass();
    expect(groups.map((g) => g.class)).toEqual([
      'administrative',
      'local_body',
      'settlement',
      'subdivision',
    ]);
    const allValues = groups.flatMap((g) => g.options.map((o) => o.value));
    expect(allValues.sort()).toEqual(
      LOCATION_TYPE_VALUES.filter((v) => !isLegacyLocationType(v)).sort(),
    );
  });

  it('nonLegacyLocationTypesByClass sorts each group narrow → broad by rank', () => {
    for (const group of nonLegacyLocationTypesByClass()) {
      const ranks = group.options.map((o) => LOCATION_TYPES[o.value].rank);
      for (let i = 1; i < ranks.length; i++) {
        expect(ranks[i]).toBeGreaterThanOrEqual(ranks[i - 1]!);
      }
    }
  });
});

describe('member-insertable location types (localities_insert_member RLS floor)', () => {
  it('is scoped to exactly settlement + subdivision, non-legacy', () => {
    expect(MEMBER_INSERTABLE_LOCATION_TYPES.sort()).toEqual(
      ['metro_city', 'city', 'town', 'village', 'suburb', 'ward', 'locality', 'hamlet'].sort(),
    );
  });

  it('mirrors the localities_insert_member migration allowlist', () => {
    // supabase/migrations/20260703000002_p4_1_member_add_layer_widen.sql —
    // if this ever fails, the SQL policy and this list have drifted.
    const sqlAllowlist = [
      'metro_city',
      'city',
      'town',
      'village',
      'suburb',
      'ward',
      'locality',
      'hamlet',
    ];
    expect(MEMBER_INSERTABLE_LOCATION_TYPES.sort()).toEqual(sqlAllowlist.sort());
  });

  it('excludes every administrative and local_body type', () => {
    for (const value of MEMBER_INSERTABLE_LOCATION_TYPES) {
      expect(['settlement', 'subdivision']).toContain(LOCATION_TYPES[value].class);
    }
  });

  it('memberInsertableLocationType rejects an administrative/local_body value', () => {
    expect(memberInsertableLocationType.safeParse('district').success).toBe(false);
    expect(memberInsertableLocationType.safeParse('gram_panchayat').success).toBe(false);
    expect(memberInsertableLocationType.safeParse('state').success).toBe(false);
  });

  it('memberInsertableLocationType accepts every member-insertable value', () => {
    for (const value of MEMBER_INSERTABLE_LOCATION_TYPES) {
      expect(memberInsertableLocationType.safeParse(value).success).toBe(true);
    }
  });

  it('memberInsertableLocationTypesByClass returns only Settlement + Subdivision groups', () => {
    const groups = memberInsertableLocationTypesByClass();
    expect(groups.map((g) => g.class)).toEqual(['settlement', 'subdivision']);
    const allValues = groups.flatMap((g) => g.options.map((o) => o.value));
    expect(allValues.sort()).toEqual([...MEMBER_INSERTABLE_LOCATION_TYPES].sort());
  });
});
