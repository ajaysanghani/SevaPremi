/**
 * Negative RLS test for event_rsvps (P2.21, 20260520000010_event_rsvps.sql).
 *
 * Verifies: anon cannot RSVP; a user cannot RSVP as someone else; you cannot
 * RSVP to a members_only event you don't host, nor to a cancelled event; a
 * non-owner cannot delete someone else's RSVP; a members_only event's RSVPs
 * are invisible to a stranger.
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

// 42501 = insufficient_privilege (RLS blocked the operation)
const INSUFFICIENT_PRIVILEGE = '42501';
// 23503 = foreign_key_violation
const FK_VIOLATION = '23503';

const HOST_ID = 'ee331111-3333-3333-3333-333333333333';
const STRANGER_ID = 'ee442222-4444-4444-4444-444444444444';
const PUBLIC_EVENT_ID = 'ee0e3333-0000-0000-0000-000000000003';
const MEMBERS_EVENT_ID = 'ee0e4444-0000-0000-0000-000000000004';
const CANCELLED_EVENT_ID = 'ee0e5555-0000-0000-0000-000000000005';
const MISSING_EVENT_ID = '00000000-0000-0000-0000-0000000000ff';

const claims = (uid: string) =>
  `set local "request.jwt.claims" = '{"sub":"${uid}","role":"authenticated"}'`;

describe.skipIf(!DB)('RLS: event_rsvps', () => {
  let sql: postgres.Sql;
  let localityId: string;

  beforeAll(async () => {
    sql = postgres(DB!);

    await sql`
      insert into auth.users (id, email, raw_user_meta_data) values
        (${HOST_ID},     'rls-rsvp-host@test.local',
         ${sql.json({ username: 'rls_rsvp_host' })}),
        (${STRANGER_ID}, 'rls-rsvp-stranger@test.local',
         ${sql.json({ username: 'rls_rsvp_stranger' })})
      on conflict (id) do nothing
    `;

    const [loc] = await sql<{ id: string }[]>`
      select id from public.localities order by created_at limit 1
    `;
    if (!loc) throw new Error('event_rsvps RLS test requires at least one seeded locality');
    localityId = loc.id;

    // Three events hosted by HOST: a public+scheduled one, a members_only one,
    // and a cancelled one.
    await sql`
      insert into public.events
        (id, slug, title, locality_id, venue, starts_at, host_id, visibility, status)
      values
        (${PUBLIC_EVENT_ID},    'rls-test-rsvp-public',    'RSVP Public',
         ${localityId}, 'Venue', now() + interval '10 days', ${HOST_ID}, 'public',       'scheduled'),
        (${MEMBERS_EVENT_ID},   'rls-test-rsvp-members',   'RSVP Members',
         ${localityId}, 'Venue', now() + interval '11 days', ${HOST_ID}, 'members_only', 'scheduled'),
        (${CANCELLED_EVENT_ID}, 'rls-test-rsvp-cancelled', 'RSVP Cancelled',
         ${localityId}, 'Venue', now() + interval '12 days', ${HOST_ID}, 'public',       'cancelled')
      on conflict (id) do nothing
    `;

    // One seeded RSVP — the host attending their own members_only event.
    await sql`
      insert into public.event_rsvps (event_id, user_id)
      values (${MEMBERS_EVENT_ID}, ${HOST_ID})
      on conflict do nothing
    `;
  });

  afterAll(async () => {
    await sql`delete from public.event_rsvps where user_id in (${HOST_ID}, ${STRANGER_ID})`;
    await sql`delete from public.events where slug like 'rls-test-rsvp-%'`;
    await sql`delete from auth.users where id in (${HOST_ID}, ${STRANGER_ID})`;
    await sql.end();
  });

  // T1 ─────────────────────────────────────────────────────────────────────
  it('T1: anon cannot INSERT an RSVP', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe('set local role anon');
        await tx`
          insert into public.event_rsvps (event_id, user_id)
          values (${PUBLIC_EVENT_ID}, ${HOST_ID})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // T2 ─────────────────────────────────────────────────────────────────────
  it('T2: a user cannot INSERT an RSVP on another user’s behalf', async () => {
    // Stranger tries to write a row with user_id = HOST. No (PUBLIC_EVENT,HOST)
    // row is seeded, so this isolates the user_id ≠ auth.uid() rejection.
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe('set local role authenticated');
        await tx.unsafe(claims(STRANGER_ID));
        await tx`
          insert into public.event_rsvps (event_id, user_id)
          values (${PUBLIC_EVENT_ID}, ${HOST_ID})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // T3 ─────────────────────────────────────────────────────────────────────
  it('T3: a stranger cannot RSVP to a members_only event they do not host', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe('set local role authenticated');
        await tx.unsafe(claims(STRANGER_ID));
        await tx`
          insert into public.event_rsvps (event_id, user_id)
          values (${MEMBERS_EVENT_ID}, ${STRANGER_ID})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // T4 ─────────────────────────────────────────────────────────────────────
  it('T4: a user cannot RSVP to a cancelled event', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe('set local role authenticated');
        await tx.unsafe(claims(STRANGER_ID));
        await tx`
          insert into public.event_rsvps (event_id, user_id)
          values (${CANCELLED_EVENT_ID}, ${STRANGER_ID})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // T5 ─────────────────────────────────────────────────────────────────────
  it('T5: a non-owner cannot DELETE someone else’s RSVP', async () => {
    let code: string | undefined;
    let didDelete = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe('set local role authenticated');
        await tx.unsafe(claims(STRANGER_ID));
        const deleted = await tx`
          delete from public.event_rsvps
           where event_id = ${MEMBERS_EVENT_ID} and user_id = ${HOST_ID}
          returning user_id
        `;
        didDelete = deleted.length > 0;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    if (code) {
      expect(code).toBe(INSUFFICIENT_PRIVILEGE);
    } else {
      expect(didDelete).toBe(false);
    }
    const [row] = await sql`
      select 1 from public.event_rsvps
       where event_id = ${MEMBERS_EVENT_ID} and user_id = ${HOST_ID}
    `;
    expect(row).toBeDefined();
  });

  // T6 ─────────────────────────────────────────────────────────────────────
  it('T6: a members_only event’s RSVPs are invisible to a stranger', async () => {
    const strangerSees = await sql.begin(async (tx) => {
      await tx.unsafe('set local role authenticated');
      await tx.unsafe(claims(STRANGER_ID));
      return tx<{ user_id: string }[]>`
        select user_id from public.event_rsvps where event_id = ${MEMBERS_EVENT_ID}
      `;
    });
    expect(strangerSees).toHaveLength(0);

    const hostSees = await sql.begin(async (tx) => {
      await tx.unsafe('set local role authenticated');
      await tx.unsafe(claims(HOST_ID));
      return tx<{ user_id: string }[]>`
        select user_id from public.event_rsvps where event_id = ${MEMBERS_EVENT_ID}
      `;
    });
    expect(hostSees).toHaveLength(1);
  });

  // T7 ─────────────────────────────────────────────────────────────────────
  it('T7: a user CAN RSVP to a public event, then see and delete their own row', async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe('set local role authenticated');
      await tx.unsafe(claims(STRANGER_ID));
      await tx`
        insert into public.event_rsvps (event_id, user_id)
        values (${PUBLIC_EVENT_ID}, ${STRANGER_ID})
      `;
      const own = await tx<{ user_id: string }[]>`
        select user_id from public.event_rsvps
         where event_id = ${PUBLIC_EVENT_ID} and user_id = ${STRANGER_ID}
      `;
      expect(own).toHaveLength(1);
      const deleted = await tx`
        delete from public.event_rsvps
         where event_id = ${PUBLIC_EVENT_ID} and user_id = ${STRANGER_ID}
        returning user_id
      `;
      expect(deleted).toHaveLength(1);
    });
  });

  // T8 ─────────────────────────────────────────────────────────────────────
  it('T8: cannot RSVP to a non-existent event', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe('set local role authenticated');
        await tx.unsafe(claims(STRANGER_ID));
        await tx`
          insert into public.event_rsvps (event_id, user_id)
          values (${MISSING_EVENT_ID}, ${STRANGER_ID})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    // The INSERT policy's WITH CHECK requires the event to exist; the FK would
    // also reject it. Either rejection is acceptable.
    expect([INSUFFICIENT_PRIVILEGE, FK_VIOLATION]).toContain(code);
  });
});
