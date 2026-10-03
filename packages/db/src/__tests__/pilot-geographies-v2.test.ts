import { describe, it, expect } from 'vitest';
import { LocalityClassificationV1Schema } from '@sevapremi/validators';
import {
  PHASE1_NODES,
  PHASE2_NODES,
  PHASE3_NODES,
  UPGRADES,
  CLASSIFICATIONS,
  EXISTING,
} from '../seed/pilot-geographies-v2';

// Full `localities` row set as verified read-only against Test
// (gjwjltwyiowqmaiothqo) on 2026-07-03, as [id, slug, parentId] tuples —
// the chunk-3 pre-check baseline this seed's assumptions are built on.
const EXISTING_ROWS_ASOF_20260703: Array<[string, string, string | null]> = [
  ['b1000000-0000-0000-0000-000000000003', 'andrad', 'b1000000-0000-0000-0000-000000000002'],
  ['a1000000-0000-0000-0000-000000000003', 'assam', 'aa000000-0000-0000-0000-000000000001'],
  ['10000000-0000-0000-0000-000000000001', 'auroville', 'a2000000-0000-0000-0000-000000000001'],
  [
    'a2000000-0000-0000-0000-000000000006',
    'bengaluru-urban',
    'a1000000-0000-0000-0000-000000000005',
  ],
  [
    '10000000-0000-0000-0000-000000000009',
    'bengaluru-ward',
    'a2000000-0000-0000-0000-000000000006',
  ],
  ['10000000-0000-0000-0000-000000000004', 'bir', 'a2000000-0000-0000-0000-000000000003'],
  ['b2000000-0000-0000-0000-000000000002', 'borivali', 'b2000000-0000-0000-0000-000000000001'],
  ['b2000000-0000-0000-0000-000000000004', 'borivali-east', 'b2000000-0000-0000-0000-000000000003'],
  [
    'b2000000-0000-0000-0000-000000000006',
    'borivali-ward-7',
    'b2000000-0000-0000-0000-000000000004',
  ],
  ['b2000000-0000-0000-0000-000000000005', 'borivali-west', 'b2000000-0000-0000-0000-000000000003'],
  ['10000000-0000-0000-0000-000000000003', 'dharamshala', 'a2000000-0000-0000-0000-000000000003'],
  [
    'b1000000-0000-0000-0000-000000000002',
    'dharamshala-block',
    'b1000000-0000-0000-0000-000000000001',
  ],
  [
    'b1000000-0000-0000-0000-000000000001',
    'dharamshala-tehsil',
    'a2000000-0000-0000-0000-000000000003',
  ],
  ['a1000000-0000-0000-0000-000000000007', 'gujarat', 'aa000000-0000-0000-0000-000000000001'],
  ['10000000-0000-0000-0000-000000000005', 'guwahati', 'a2000000-0000-0000-0000-000000000004'],
  [
    'a1000000-0000-0000-0000-000000000002',
    'himachal-pradesh',
    'aa000000-0000-0000-0000-000000000001',
  ],
  ['aa000000-0000-0000-0000-000000000001', 'india', null],
  ['10000000-0000-0000-0000-000000000012', 'jaipur', 'a2000000-0000-0000-0000-000000000005'],
  [
    'a2000000-0000-0000-0000-000000000005',
    'jaipur-district',
    'a1000000-0000-0000-0000-000000000004',
  ],
  [
    'a2000000-0000-0000-0000-000000000004',
    'kamrup-metropolitan',
    'a1000000-0000-0000-0000-000000000003',
  ],
  ['a2000000-0000-0000-0000-000000000003', 'kangra', 'a1000000-0000-0000-0000-000000000002'],
  ['a1000000-0000-0000-0000-000000000005', 'karnataka', 'aa000000-0000-0000-0000-000000000001'],
  ['a1000000-0000-0000-0000-000000000006', 'maharashtra', 'aa000000-0000-0000-0000-000000000001'],
  ['10000000-0000-0000-0000-000000000006', 'meghalaya', 'aa000000-0000-0000-0000-000000000001'],
  ['b2000000-0000-0000-0000-000000000003', 'mumbai', 'b2000000-0000-0000-0000-000000000002'],
  ['a2000000-0000-0000-0000-000000000008', 'mumbai-city', 'a1000000-0000-0000-0000-000000000006'],
  [
    'b2000000-0000-0000-0000-000000000001',
    'mumbai-suburban',
    'a1000000-0000-0000-0000-000000000006',
  ],
  ['10000000-0000-0000-0000-000000000011', 'mumbai-ward', 'a2000000-0000-0000-0000-000000000008'],
  ['10000000-0000-0000-0000-000000000007', 'nagaland', 'aa000000-0000-0000-0000-000000000001'],
  ['10000000-0000-0000-0000-000000000008', 'patdi-block', 'a2000000-0000-0000-0000-000000000009'],
  ['a2000000-0000-0000-0000-000000000007', 'pune', 'a1000000-0000-0000-0000-000000000006'],
  ['10000000-0000-0000-0000-000000000010', 'pune-ward', 'a2000000-0000-0000-0000-000000000007'],
  ['a1000000-0000-0000-0000-000000000004', 'rajasthan', 'aa000000-0000-0000-0000-000000000001'],
  [
    'b2000000-0000-0000-0000-000000000007',
    'rajendra-nagar-borivali',
    'b2000000-0000-0000-0000-000000000004',
  ],
  ['b1000000-0000-0000-0000-000000000004', 'saalig', 'b1000000-0000-0000-0000-000000000003'],
  ['b1000000-0000-0000-0000-000000000006', 'sidhbari', 'b1000000-0000-0000-0000-000000000005'],
  [
    'b1000000-0000-0000-0000-000000000005',
    'sidhbari-gram-panchayat',
    'b1000000-0000-0000-0000-000000000002',
  ],
  ['a2000000-0000-0000-0000-000000000009', 'surendranagar', 'a1000000-0000-0000-0000-000000000007'],
  ['a1000000-0000-0000-0000-000000000001', 'tamil-nadu', 'aa000000-0000-0000-0000-000000000001'],
  [
    '10000000-0000-0000-0000-000000000002',
    'tiruvannamalai',
    'a2000000-0000-0000-0000-000000000002',
  ],
  [
    'a2000000-0000-0000-0000-000000000002',
    'tiruvannamalai-district',
    'a1000000-0000-0000-0000-000000000001',
  ],
  ['a2000000-0000-0000-0000-000000000001', 'viluppuram', 'a1000000-0000-0000-0000-000000000001'],
];

type Node = { slug: string; parentId: string | null };

function buildPostSeedGraph(): Map<string, Node> {
  const graph = new Map<string, Node>();
  for (const [id, slug, parentId] of EXISTING_ROWS_ASOF_20260703) {
    graph.set(id, { slug, parentId });
  }
  for (const node of [...PHASE1_NODES, ...PHASE2_NODES, ...PHASE3_NODES]) {
    graph.set(node.id, { slug: node.slug, parentId: node.parentId });
  }
  // Apply UPGRADES on top (reparents/renames) — same effect as the seed's
  // slug-guarded UPDATEs, applied unconditionally here since the baseline
  // is known-good.
  for (const u of UPGRADES) {
    const existing = graph.get(u.id);
    if (!existing) throw new Error(`UPGRADE targets unknown id ${u.id}`);
    graph.set(u.id, {
      slug: u.setSlug ?? existing.slug,
      parentId: u.setParentId ?? existing.parentId,
    });
  }
  return graph;
}

function ancestorSlugChain(graph: Map<string, Node>, id: string): string[] {
  const chain: string[] = [];
  let current: string | null = id;
  const seen = new Set<string>();
  while (current) {
    if (seen.has(current)) throw new Error(`cycle detected walking up from ${id}`);
    seen.add(current);
    const node: Node | undefined = graph.get(current);
    if (!node) throw new Error(`parent ref does not resolve: ${current} (chain from ${id})`);
    chain.push(node.slug);
    current = node.parentId;
  }
  return chain;
}

describe('pilot-geographies-v2 — classification parses via the validator', () => {
  it('produced exactly 24 classified rows (plan §10 verification count)', () => {
    expect(CLASSIFICATIONS).toHaveLength(24);
  });

  it('every classification re-parses cleanly through LocalityClassificationV1Schema', () => {
    for (const row of CLASSIFICATIONS) {
      const result = LocalityClassificationV1Schema.safeParse(row.classification);
      expect(result.success, `'${row.slug}' classification failed to parse`).toBe(true);
    }
  });

  it('every classified row has a resolvable id in the seeded graph', () => {
    const graph = buildPostSeedGraph();
    for (const row of CLASSIFICATIONS) {
      expect(graph.has(row.id), `classification id ${row.id} ('${row.slug}') not in graph`).toBe(
        true,
      );
    }
  });
});

describe('pilot-geographies-v2 — parent refs resolve', () => {
  it('every new node parent_id resolves to a known id', () => {
    const graph = buildPostSeedGraph();
    for (const node of [...PHASE1_NODES, ...PHASE2_NODES, ...PHASE3_NODES]) {
      expect(graph.has(node.parentId), `${node.slug} parent ${node.parentId} unresolved`).toBe(
        true,
      );
    }
  });

  it('every upgrade parent_id (when set) resolves to a known id', () => {
    const graph = buildPostSeedGraph();
    for (const u of UPGRADES) {
      if (!u.setParentId) continue;
      expect(
        graph.has(u.setParentId),
        `upgrade ${u.id} new parent ${u.setParentId} unresolved`,
      ).toBe(true);
    }
  });

  it('EXISTING ids referenced by this seed all exist in the verified baseline', () => {
    const baselineIds = new Set(EXISTING_ROWS_ASOF_20260703.map(([id]) => id));
    for (const [key, id] of Object.entries(EXISTING)) {
      expect(
        baselineIds.has(id),
        `EXISTING.${key} (${id}) not found in the verified baseline`,
      ).toBe(true);
    }
  });
});

describe('pilot-geographies-v2 — subtree slug uniqueness (guards the pune-city case)', () => {
  it('no seeded locality has a repeated slug within its own ancestor chain', () => {
    const graph = buildPostSeedGraph();
    for (const [id, node] of graph) {
      const chain = ancestorSlugChain(graph, id);
      const unique = new Set(chain);
      expect(
        unique.size,
        `'${node.slug}' (${id}) has a repeated slug in its path: [${chain.join(', ')}]`,
      ).toBe(chain.length);
    }
  });

  it('pune district and the new Pune city node have distinct slugs', () => {
    const graph = buildPostSeedGraph();
    const puneDistrict = graph.get(EXISTING.puneDistrict);
    const puneCityNode = [...PHASE1_NODES, ...PHASE2_NODES, ...PHASE3_NODES].find(
      (n) => n.parentId === EXISTING.puneDistrict && n.layer === 'metro_city',
    );
    expect(puneDistrict?.slug).toBe('pune');
    expect(puneCityNode?.slug).toBe('pune-city');
    expect(puneCityNode?.slug).not.toBe(puneDistrict?.slug);
  });

  it('every locality id is unique across the seeded graph', () => {
    const allIds = [
      ...EXISTING_ROWS_ASOF_20260703.map(([id]) => id),
      ...PHASE1_NODES.map((n) => n.id),
      ...PHASE2_NODES.map((n) => n.id),
      ...PHASE3_NODES.map((n) => n.id),
    ];
    expect(new Set(allIds).size).toBe(allIds.length);
  });
});
