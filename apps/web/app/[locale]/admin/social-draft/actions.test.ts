import { describe, it, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------------------
// Module mocks. isContentAdmin is mocked directly so each test controls the
// editorial gate; draftSocialPosts is mocked so we can assert the gate blocks
// AI spend before it is ever reached.
// ---------------------------------------------------------------------------

vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@sevapremi/analytics', () => ({ track: vi.fn() }));
vi.mock('@sevapremi/ai', () => ({ draftSocialPosts: vi.fn() }));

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

import { triggerSocialDraft } from './actions';
import { createAdminClient } from '@/lib/supabase/server';
import { draftSocialPosts } from '@sevapremi/ai';

// ---------------------------------------------------------------------------
// Chainable Supabase stubs (mirrors lib/taxonomy/actions.test.ts convention).
// ---------------------------------------------------------------------------

type Terminal = Record<string, unknown>;

function makeChain(terminal: Terminal = {}) {
  const chain: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'insert', 'order', 'limit']) {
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

function makeAdmin(queue: ReturnType<typeof makeChain>[]) {
  let idx = 0;
  return { from: vi.fn(() => queue[idx++] ?? makeChain()) };
}

const DRAFT = {
  instagram_carousel: ['slide 1', 'slide 2'],
  x_thread: ['tweet 1', 'tweet 2'],
  linkedin_long: 'A longer post.',
  model: 'claude-haiku-4-5',
  cost_usd: 0.0012,
  input_tokens: 100,
  output_tokens: 200,
  latency_ms: 500,
};

const VALID_INPUT = {
  story_title: 'A Clean Lake Story',
  story_body_md: 'x'.repeat(40),
  locale: 'en',
};

const EDITOR = { id: 'editor-uuid-001' };

beforeEach(() => {
  _isContentAdmin = false;
  _admin = makeAdmin([]);
  vi.clearAllMocks();
  vi.mocked(draftSocialPosts).mockResolvedValue(DRAFT);
});

describe('triggerSocialDraft — editorial gate', () => {
  it('blocks a non-editorial member before any AI budget is spent', async () => {
    _client = makeClient(EDITOR);
    _isContentAdmin = false;

    const result = await triggerSocialDraft(VALID_INPUT);

    expect(result).toEqual({ ok: false, error: 'Editorial access required.' });
    // The security-critical assertion: no AI call, no service-role client.
    expect(draftSocialPosts).not.toHaveBeenCalled();
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it('happy path: an editorial user generates a draft and persists it', async () => {
    _client = makeClient(EDITOR);
    _isContentAdmin = true;
    _admin = makeAdmin([
      // insert: from('ai_suggestions').insert().select('id').single()
      makeChain({
        single: vi.fn().mockResolvedValue({ data: { id: 'suggestion-uuid-1' }, error: null }),
      }),
      // fire-and-forget: from('ai_interactions').insert()
      makeChain({ insert: vi.fn().mockResolvedValue({ error: null }) }),
    ]);

    const result = await triggerSocialDraft(VALID_INPUT);

    expect(result).toEqual({
      ok: true,
      suggestion_id: 'suggestion-uuid-1',
      cost_usd: DRAFT.cost_usd,
    });
    expect(draftSocialPosts).toHaveBeenCalledOnce();
  });

  it('rejects malformed input before any auth, role, or AI work', async () => {
    _client = makeClient(EDITOR);
    _isContentAdmin = true;

    const result = await triggerSocialDraft({ story_title: 'hi', story_body_md: 'too short' });

    expect(result).toMatchObject({ ok: false });
    expect(draftSocialPosts).not.toHaveBeenCalled();
    expect(createAdminClient).not.toHaveBeenCalled();
  });
});
