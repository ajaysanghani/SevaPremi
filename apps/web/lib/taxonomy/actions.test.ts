import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

// ---------------------------------------------------------------------------
// Chainable Supabase mock helpers
// ---------------------------------------------------------------------------

type Override = Record<string, unknown>;

/**
 * Builds a chainable Supabase query stub. Every method returns `this` so
 * arbitrary chains work. Pass `overrides` to replace terminal methods with
 * resolved promises for that specific call.
 */
function makeChain(overrides: Override = {}) {
  const chain: Record<string, unknown> = {};
  for (const m of [
    'select',
    'eq',
    'is',
    'in',
    'limit',
    'order',
    'insert',
    'update',
    'delete',
    'gte',
  ]) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  chain.maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
  chain.single = vi.fn().mockResolvedValue({ data: null, error: null });
  Object.assign(chain, overrides);
  return chain;
}

/** Describes the expected response for a single from() call. */
type FromEntry =
  | { type: 'rate'; count?: number }
  | { type: 'maybe'; data?: unknown }
  | { type: 'single'; data?: unknown; error?: unknown };

/**
 * Builds a mock Supabase client that serves from() responses in order from
 * the provided queue.
 *   rate  — terminates at gte() with a { count } response (rate-limit queries)
 *   maybe — terminates at maybySingle()
 *   single — terminates at single()
 */
function makeClient(user: { id: string } | null, queue: FromEntry[]) {
  let idx = 0;
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user } }),
    },
    from: vi.fn().mockImplementation(() => {
      const entry = queue[idx++];
      if (!entry) return makeChain();
      if (entry.type === 'rate') {
        return makeChain({
          gte: vi.fn().mockResolvedValue({ data: null, count: entry.count ?? 0, error: null }),
        });
      }
      if (entry.type === 'maybe') {
        return makeChain({
          maybySingle: vi.fn().mockResolvedValue({ data: entry.data ?? null, error: null }),
          maybeSingle: vi.fn().mockResolvedValue({ data: entry.data ?? null, error: null }),
        });
      }
      if (entry.type === 'single') {
        return makeChain({
          single: vi.fn().mockResolvedValue({
            data: entry.data ?? null,
            error: entry.error ?? null,
          }),
        });
      }
      return makeChain();
    }),
  };
}

function makeAdminClient() {
  return {
    from: vi
      .fn()
      .mockReturnValue(makeChain({ insert: vi.fn().mockResolvedValue({ error: null }) })),
  };
}

// ---------------------------------------------------------------------------
// Module-level references mutated per-test (vi.mock factory captures them)
// ---------------------------------------------------------------------------

let _client: ReturnType<typeof makeClient>;
let _adminClient: ReturnType<typeof makeAdminClient>;

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => _client),
  createAdminClient: vi.fn(() => _adminClient),
}));

import { createTag, createCategory, createLocality } from './actions';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

// Three zero-count rate-limit responses (one per table in checkRateLimit)
const RATE_PASS: FromEntry[] = [
  { type: 'rate', count: 0 },
  { type: 'rate', count: 0 },
  { type: 'rate', count: 0 },
];

const AUTHENTICATED_USER = { id: 'user-uuid-001' };

// ---------------------------------------------------------------------------
// createTag
// ---------------------------------------------------------------------------

describe('createTag', () => {
  beforeEach(() => {
    _adminClient = makeAdminClient();
  });

  it('returns error when unauthenticated (RLS negative)', async () => {
    _client = makeClient(null, []);
    const result = await createTag({ label: 'environment' });
    expect(result).toMatchObject({ ok: false, error: 'Sign in to add tags.' });
  });

  it('happy path: normalises slug and returns hub URL', async () => {
    _client = makeClient(AUTHENTICATED_USER, [
      ...RATE_PASS,
      { type: 'maybe', data: null }, // no collision
      { type: 'single', data: { id: 'tag-uuid' } }, // insert succeeds
    ]);
    const result = await createTag({ label: 'Clean Water Access' });
    expect(result).toMatchObject({
      ok: true,
      slug: 'clean-water-access',
      hubUrl: '/tags/clean-water-access',
      label: 'clean-water-access',
      id: 'tag-uuid',
    });
  });

  it('returns collision error when canonical tag already exists', async () => {
    _client = makeClient(AUTHENTICATED_USER, [
      ...RATE_PASS,
      { type: 'maybe', data: { canonical_tag: 'waste-management' } }, // collision
    ]);
    const result = await createTag({ label: 'Waste Management' });
    expect(result).toMatchObject({
      ok: false,
      collision: true,
      existingSlug: 'waste-management',
    });
  });

  it('rejects labels that are too short', async () => {
    _client = makeClient(AUTHENTICATED_USER, []);
    const result = await createTag({ label: 'x' });
    expect(result).toMatchObject({ ok: false });
    expect(result.ok).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// createCategory
// ---------------------------------------------------------------------------

describe('createCategory', () => {
  const PARENT_ID = '11111111-1111-1111-1111-111111111111';

  beforeEach(() => {
    _adminClient = makeAdminClient();
  });

  it('returns error when unauthenticated (RLS negative)', async () => {
    _client = makeClient(null, []);
    const result = await createCategory({ label: 'Drinking Water', parentId: PARENT_ID });
    expect(result).toMatchObject({ ok: false, error: 'Sign in to add categories.' });
  });

  it('happy path: inserts subcategory and returns hub URL', async () => {
    _client = makeClient(AUTHENTICATED_USER, [
      ...RATE_PASS,
      { type: 'maybe', data: { id: PARENT_ID } }, // parent exists
      { type: 'maybe', data: null }, // no slug collision
      { type: 'single', data: { id: 'cat-uuid' } }, // insert
    ]);
    const result = await createCategory({ label: 'River Pollution', parentId: PARENT_ID });
    expect(result).toMatchObject({
      ok: true,
      slug: 'river-pollution',
      hubUrl: '/categories/river-pollution',
      label: 'River Pollution',
      id: 'cat-uuid',
    });
  });

  it('returns error when parent category does not exist', async () => {
    _client = makeClient(AUTHENTICATED_USER, [
      ...RATE_PASS,
      { type: 'maybe', data: null }, // parent not found
    ]);
    const result = await createCategory({ label: 'River Pollution', parentId: PARENT_ID });
    expect(result).toMatchObject({ ok: false, error: 'Selected parent category not found.' });
  });
});

// ---------------------------------------------------------------------------
// createLocality
// ---------------------------------------------------------------------------

describe('createLocality', () => {
  const PARENT_ID = '22222222-2222-2222-2222-222222222222';

  beforeEach(() => {
    _adminClient = makeAdminClient();
  });

  it('returns error when unauthenticated (RLS negative)', async () => {
    _client = makeClient(null, []);
    const result = await createLocality({
      name: 'Green Ward',
      parentId: PARENT_ID,
      layer: 'locality',
    });
    expect(result).toMatchObject({ ok: false, error: 'Sign in to add localities.' });
  });

  it('happy path: inserts emergent locality and returns hub URL', async () => {
    _client = makeClient(AUTHENTICATED_USER, [
      ...RATE_PASS,
      { type: 'maybe', data: { id: PARENT_ID, name: 'Chennai' } }, // parent exists
      { type: 'maybe', data: null }, // no slug collision
      { type: 'single', data: { id: 'loc-uuid' } }, // insert
    ]);
    const result = await createLocality({
      name: 'Green Ward',
      parentId: PARENT_ID,
      layer: 'locality',
    });
    expect(result).toMatchObject({
      ok: true,
      slug: 'green-ward',
      hubUrl: '/localities/green-ward',
      label: 'Green Ward',
      id: 'loc-uuid',
    });
  });

  it('returns error when parent locality does not exist', async () => {
    _client = makeClient(AUTHENTICATED_USER, [
      ...RATE_PASS,
      { type: 'maybe', data: null }, // parent not found
    ]);
    const result = await createLocality({
      name: 'Green Ward',
      parentId: PARENT_ID,
      layer: 'locality',
    });
    expect(result).toMatchObject({ ok: false, error: 'Selected parent locality not found.' });
  });

  it('accepts a non-legacy, member-insertable LOCATION_TYPES value from the new picker (ADR 016)', async () => {
    _client = makeClient(AUTHENTICATED_USER, [
      ...RATE_PASS,
      { type: 'maybe', data: { id: PARENT_ID, name: 'Kangra' } }, // parent exists
      { type: 'maybe', data: null }, // no slug collision
      { type: 'single', data: { id: 'loc-uuid-2' } }, // insert
    ]);
    const result = await createLocality({
      name: 'Andrad Ward',
      parentId: PARENT_ID,
      layer: 'ward',
    });
    expect(result).toMatchObject({
      ok: true,
      slug: 'andrad-ward',
      id: 'loc-uuid-2',
    });
  });

  it('rejects an administrative/local_body type — member self-serve stays settlement+subdivision only', async () => {
    _client = makeClient(AUTHENTICATED_USER, []);
    const result = await createLocality({
      name: 'Andrad Gram Panchayat',
      parentId: PARENT_ID,
      layer: 'gram_panchayat',
    });
    expect(result).toMatchObject({ ok: false, error: 'Please choose a locality type' });
  });

  it('rejects a layer value outside the 23-value taxonomy', async () => {
    _client = makeClient(AUTHENTICATED_USER, []);
    const result = await createLocality({
      name: 'Green Ward',
      parentId: PARENT_ID,
      layer: 'planet',
    });
    expect(result).toMatchObject({ ok: false, error: 'Please choose a locality type' });
  });
});
