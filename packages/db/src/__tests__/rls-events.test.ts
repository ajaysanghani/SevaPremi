/**
 * Negative RLS test for events (P2.21, migration 20260519000010_events.sql).
 *
 * Verifies: anon cannot write; a non-host cannot UPDATE/DELETE someone else's
 * event; a members_only event is invisible to a random authenticated user;
 * the both-or-neither circle-link and ends-after-starts CHECKs hold.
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
// 23514 = check_violation (CHECK constraint failure)
const CHECK_VIOLATION = '23514';

const HOST_ID = 'ee111111-1111-1111-1111-111111111111';
const STRANGER_ID = 'ee222222-2222-2222-2222-222222222222';
const PUBLIC_EVENT_ID = 'ee0e1111-0000-0000-0000-000000000001';
const MEMBERS_EVENT_ID = 'ee0e2222-0000-0000-0000-000000000002';

describe.skipIf(!DB)('RLS: events', () => {
  let sql: postgres.Sql;
  let localityId: string;

  beforeAll(async () => {
    sql = postgres(DB!);

    // Two real users — handle_new_user fills public.profiles from auth.users.
    await sql`
      insert into auth.users (id, email, raw_user_meta_data) values
        (${HOST_ID},     'rls-events-host@test.local',
         ${sql.json({ username: 'rls_events_host' })}),
        (${STRANGER_ID}, 'rls-events-stranger@test.local',
         ${sql.json({ username: 'rls_events_stranger' })})
      on conflict (id) do nothing
    `;

    const [loc] = await sql<{ id: string }[]>`
      select id from public.localities order by created_at limit 1
    `;
    if (!loc) throw new Error('events RLS test requires at least one seeded locality');
    localityId = loc.id;

    // Seed two events via service-role (bypasses RLS): one public, one
    // members_only, both hosted by HOST_ID.
    await sql`
      insert into public.events
        (id, slug, title, locality_id, venue, starts_at, host_id, visibility)
      values
        (${PUBLIC_EVENT_ID}, 'rls-test-events-public', 'RLS Public Event',
         ${localityId}, 'Test Venue', now() + interval '10 days',
         ${HOST_ID}, 'public'),
        (${MEMBERS_EVENT_ID}, 'rls-test-events-members', 'RLS Members Event',
         ${localityId}, 'Test Venue', now() + interval '11 days',
         ${HOST_ID}, 'members_only')
      on conflict (id) do nothing
    `;
  });

  afterAll(async () => {
    // events.host_id is ON DELETE RESTRICT — events must go before users.
    await sql`delete from public.events where slug like 'rls-test-events-%'`;
    await sql`delete from auth.users where id in (${HOST_ID}, ${STRANGER_ID})`;
    await sql.end();
  });

  // T1 ─────────────────────────────────────────────────────────────────────
  it('T1: anon cannot INSERT into events', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe('set local role anon');
        await tx`
          insert into public.events
            (slug, title, locality_id, venue, starts_at, host_id)
          values
            ('rls-test-events-anon', 'Anon should not insert this',
             ${localityId}, 'Nowhere', now() + interval '5 days', ${HOST_ID})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  // T2 ─────────────────────────────────────────────────────────────────────
  it('T2: a non-host cannot UPDATE someone else’s event', async () => {
    let code: string | undefined;
    let didUpdate = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe('set local role authenticated');
        await tx.unsafe(
          `set local "request.jwt.claims" = '{"sub":"${STRANGER_ID}","role":"authenticated"}'`,
        );
        const updated = await tx`
          update public.events set title = 'hijacked'
           where id = ${PUBLIC_EVENT_ID}
          returning id
        `;
        didUpdate = updated.length > 0;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    // Either rejected outright (42501) or the USING clause matched zero rows.
    if (code) {
      expect(code).toBe(INSUFFICIENT_PRIVILEGE);
    } else {
      expect(didUpdate).toBe(false);
      const [row] = await sql<{ title: string }[]>`
        select title from public.events where id = ${PUBLIC_EVENT_ID}
      `;
      expect(row?.title).toBe('RLS Public Event');
    }
  });

  // T3 ─────────────────────────────────────────────────────────────────────
  it('T3: a non-host cannot DELETE someone else’s event', async () => {
    let code: string | undefined;
    let didDelete = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe('set local role authenticated');
        await tx.unsafe(
          `set local "request.jwt.claims" = '{"sub":"${STRANGER_ID}","role":"authenticated"}'`,
        );
        const deleted = await tx`
          delete from public.events where id = ${PUBLIC_EVENT_ID} returning id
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
    const [row] = await sql<{ id: string }[]>`
      select id from public.events where id = ${PUBLIC_EVENT_ID}
    `;
    expect(row?.id).toBe(PUBLIC_EVENT_ID);
  });

  // T4 ─────────────────────────────────────────────────────────────────────
  it('T4: a members_only event is invisible to a non-host user', async () => {
    const seen = await sql.begin(async (tx) => {
      await tx.unsafe('set local role authenticated');
      await tx.unsafe(
        `set local "request.jwt.claims" = '{"sub":"${STRANGER_ID}","role":"authenticated"}'`,
      );
      return tx<{ id: string }[]>`
        select id from public.events
         where id in (${PUBLIC_EVENT_ID}, ${MEMBERS_EVENT_ID})
      `;
    });
    // The stranger sees the public event but NOT the members_only one.
    expect(seen.map((r) => r.id)).toEqual([PUBLIC_EVENT_ID]);
  });

  // T4b ────────────────────────────────────────────────────────────────────
  it('T4b: the host CAN see their own members_only event', async () => {
    const seen = await sql.begin(async (tx) => {
      await tx.unsafe('set local role authenticated');
      await tx.unsafe(
        `set local "request.jwt.claims" = '{"sub":"${HOST_ID}","role":"authenticated"}'`,
      );
      return tx<{ id: string }[]>`
        select id from public.events where id = ${MEMBERS_EVENT_ID}
      `;
    });
    expect(seen).toHaveLength(1);
  });

  // T5 ─────────────────────────────────────────────────────────────────────
  it('T5: a half-set circle link violates the both-or-neither CHECK', async () => {
    let code: string | undefined;
    try {
      await sql`
        insert into public.events
          (slug, title, locality_id, venue, starts_at, host_id,
           linked_circle_type, linked_circle_id)
        values
          ('rls-test-events-halflink', 'Half-linked event',
           ${localityId}, 'Test Venue', now() + interval '6 days', ${HOST_ID},
           'action_circle', null)
      `;
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);
  });

  // T6 ─────────────────────────────────────────────────────────────────────
  it('T6: ends_at on/before starts_at violates the ends-after-starts CHECK', async () => {
    let code: string | undefined;
    try {
      await sql`
        insert into public.events
          (slug, title, locality_id, venue, starts_at, ends_at, host_id)
        values
          ('rls-test-events-badtime', 'Time-travelling event',
           ${localityId}, 'Test Venue',
           now() + interval '7 days', now() + interval '7 days', ${HOST_ID})
      `;
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(CHECK_VIOLATION);
  });
});
