/**
 * RLS negative tests · Clusters 14, 15, 17
 * Support tickets · Crisis events · Payments
 */
import { describe, it, expect } from 'vitest';
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
const sql = DB ? postgres(DB) : null;

// ---------------------------------------------------------------------------
// Cluster 14 · support_tickets
// ---------------------------------------------------------------------------
describe.skipIf(!DB)('RLS · Cluster 14 · support_tickets', () => {
  it('NT-14a: anon cannot INSERT support ticket', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.support_tickets
            (reporter_id, kind, subject, body)
          values
            (gen_random_uuid(), 'bug_report', 'Test', 'Test body text here.')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-14b: anon cannot INSERT support ticket message', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.support_ticket_messages
            (ticket_id, author_id, body)
          values
            (gen_random_uuid(), gen_random_uuid(), 'Test message')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-14c: authenticated cannot UPDATE support ticket', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`update public.support_tickets set status = 'closed' where false`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});

// ---------------------------------------------------------------------------
// Cluster 15 · crisis_events
// ---------------------------------------------------------------------------
describe.skipIf(!DB)('RLS · Cluster 15 · crisis_events', () => {
  it('NT-15a: anon cannot INSERT crisis_event', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.crisis_events
            (slug, kind, title, summary, started_at)
          values
            ('test-flood', 'flood', 'Test', 'Test summary here.', now())
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-15b: authenticated cannot INSERT crisis_event', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.crisis_events
            (slug, kind, title, summary, started_at)
          values
            ('test-flood-2', 'flood', 'Test', 'Test summary here.', now())
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  // NT-15c would test crisis_updates INSERT, but that table is [on-ship].
  // Negative test ships with the crisis detail UI feature PR.
});

// ---------------------------------------------------------------------------
// Cluster 17 · wallets / transactions / webhook_events
// ---------------------------------------------------------------------------
describe.skipIf(!DB)('RLS · Cluster 17 · wallets', () => {
  it('NT-17a: anon cannot INSERT wallet', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.wallets (profile_id)
          values (gen_random_uuid())
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-17b: authenticated cannot directly INSERT transaction', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.transactions
            (wallet_id, kind, amount_paise, balance_after_paise)
          values
            (gen_random_uuid(), 'credit', 100, 100)
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-17c: anon cannot access webhook_events', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`select * from public.webhook_events limit 1`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-17d: authenticated cannot INSERT webhook_event', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.webhook_events
            (provider, event_id, event_type, payload)
          values
            ('razorpay', 'evt_test', 'payment.captured', '{}')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});
