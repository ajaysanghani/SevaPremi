import { describe, it, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------------------
// Module mocks. isContentAdmin is mocked directly so each test controls the
// editorial gate without reconstructing the platform_roles query chain.
// ---------------------------------------------------------------------------

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@sevapremi/analytics', () => ({ track: vi.fn() }));

let _client: ReturnType<typeof makeClient>;
let _admin: ReturnType<typeof makeAdmin>;
let _isContentAdmin = false;

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => _client),
  createAdminClient: vi.fn(() => _admin),
}));

vi.mock('@/lib/auth/roles', () => ({
  isContentAdmin: vi.fn(() => Promise.resolve(_isContentAdmin)),
}));

import { makeDecision } from './actions';
import { createAdminClient } from '@/lib/supabase/server';

// ---------------------------------------------------------------------------
// Chainable Supabase stubs (mirrors lib/taxonomy/actions.test.ts convention).
// ---------------------------------------------------------------------------

type Terminal = Record<string, unknown>;

function makeChain(terminal: Terminal = {}) {
  const chain: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'update', 'upsert', 'insert', 'order', 'limit']) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  chain.single = vi.fn().mockResolvedValue({ data: null, error: null });
  Object.assign(chain, terminal);
  return chain;
}

function makeClient(user: { id: string } | null) {
  return {
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) },
  };
}

/** Serves from() calls in order from the queue. */
function makeAdmin(queue: ReturnType<typeof makeChain>[]) {
  let idx = 0;
  return { from: vi.fn(() => queue[idx++] ?? makeChain()) };
}

const SUGGESTION_ID = '11111111-1111-1111-1111-111111111111';
const VALID_INPUT = { suggestionId: SUGGESTION_ID, decision: 'accept' as const };
const EDITOR = { id: 'editor-uuid-001' };

beforeEach(() => {
  _isContentAdmin = false;
  _admin = makeAdmin([]);
  vi.clearAllMocks();
});

describe('makeDecision — editorial gate', () => {
  it('blocks an authenticated non-editorial member and never touches the admin client', async () => {
    _client = makeClient(EDITOR);
    _isContentAdmin = false;

    const result = await makeDecision(VALID_INPUT);

    expect(result).toEqual({ ok: false, error: 'Editorial access required.' });
    // The RLS-bypassing service-role client must not be reached.
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it('happy path: an editorial user records the decision', async () => {
    _client = makeClient(EDITOR);
    _isContentAdmin = true;
    _admin = makeAdmin([
      // read: from('ai_suggestions').select().eq().single()
      makeChain({
        single: vi.fn().mockResolvedValue({
          data: {
            id: SUGGESTION_ID,
            surface: 'social_drafter',
            kind: 'social_post_draft',
            created_at: '2026-07-16T00:00:00.000Z',
            status: 'pending',
          },
          error: null,
        }),
      }),
      // upsert: from('editorial_inbox').upsert()
      makeChain({ upsert: vi.fn().mockResolvedValue({ error: null }) }),
      // update: from('ai_suggestions').update().eq()
      makeChain({ eq: vi.fn().mockResolvedValue({ error: null }) }),
    ]);

    const result = await makeDecision(VALID_INPUT);

    expect(result).toEqual({ ok: true });
    expect(createAdminClient).toHaveBeenCalledOnce();
  });

  it('rejects malformed input before any auth or role work', async () => {
    _client = makeClient(EDITOR);
    _isContentAdmin = true;

    const result = await makeDecision({ suggestionId: 'not-a-uuid', decision: 'accept' });

    expect(result).toEqual({ ok: false, error: 'Invalid input.' });
    expect(createAdminClient).not.toHaveBeenCalled();
  });
});
