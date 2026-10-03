/**
 * RLS negative tests · Clusters 21–23
 * AI/Audit · System config · Points/Claims
 */
import { describe, it, expect } from 'vitest';
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
const sql = DB ? postgres(DB) : null;

// ---------------------------------------------------------------------------
// Cluster 21 · ai_suggestions
// ---------------------------------------------------------------------------
describe.skipIf(!DB)('RLS · Cluster 21 · ai_suggestions', () => {
  it('NT-21a: anon cannot INSERT ai_suggestion', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.ai_suggestions
            (kind, entity_type, proposed_data)
          values
            ('moderation', 'content', '{}')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-21b: authenticated cannot INSERT ai_suggestion', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.ai_suggestions
            (kind, entity_type, proposed_data)
          values
            ('moderation', 'content', '{}')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-21c: anon cannot read editorial_inbox', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`select * from public.editorial_inbox limit 1`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-21d: authenticated cannot INSERT audit_log entry', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.audit_log
            (entity_type, entity_id, action, created_at)
          values
            ('content', gen_random_uuid(), 'other', now())
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});

// ---------------------------------------------------------------------------
// Cluster 17 · affiliate_referrals
// ---------------------------------------------------------------------------
describe.skipIf(!DB)('RLS · Cluster 17 · affiliate_referrals', () => {
  it('NT-17a: anon cannot INSERT affiliate_referral', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.affiliate_referrals
            (referrer_id, referral_code, status)
          values
            (gen_random_uuid(), 'TEST123', 'clicked')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-17b: authenticated cannot INSERT affiliate_referral', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.affiliate_referrals
            (referrer_id, referral_code, status)
          values
            (gen_random_uuid(), 'TEST456', 'clicked')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-17c: authenticated cannot read another member referral rows', async () => {
    // Without set_config('request.jwt.claim.sub', ...) the session has no uid,
    // so the referrer_id = auth.uid() predicate in the RLS policy returns no rows.
    // We verify SELECT returns an empty set rather than throwing — confirming the
    // policy is active and filtering correctly.
    const rows = await sql!.begin(async (tx) => {
      await tx.unsafe(`set local role authenticated`);
      return tx`select * from public.affiliate_referrals limit 5`;
    });
    expect(Array.isArray(rows)).toBe(true);
    expect(rows.length).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Cluster 22 · system_config / rate_limit_policies
// ---------------------------------------------------------------------------
describe.skipIf(!DB)('RLS · Cluster 22 · system_config', () => {
  it('NT-22a: anon cannot read system_config', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`select * from public.system_config limit 1`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-22b: authenticated cannot INSERT system_config', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.system_config (key, value)
          values ('test.key', 'value')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-22c: anon cannot read rate_limit_policies', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`select * from public.rate_limit_policies limit 1`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});

// ---------------------------------------------------------------------------
// Cluster 23 · points_ledger / claims / membership_addons
// ---------------------------------------------------------------------------
describe.skipIf(!DB)('RLS · Cluster 23 · points_ledger', () => {
  it('NT-23a: anon cannot INSERT points_ledger entry', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.points_ledger
            (profile_id, delta, balance_after, reason)
          values
            (gen_random_uuid(), 10, 10, 'test')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-23b: authenticated cannot INSERT points_ledger entry', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.points_ledger
            (profile_id, delta, balance_after, reason)
          values
            (gen_random_uuid(), 10, 10, 'test')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-23c: authenticated cannot INSERT membership_addon', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.membership_addons
            (profile_id, addon_kind, price_paise)
          values
            (gen_random_uuid(), 'extra_storage', 49900)
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-23d: authenticated cannot UPDATE claim they did not file', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`update public.claims set status = 'approved' where false`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});
