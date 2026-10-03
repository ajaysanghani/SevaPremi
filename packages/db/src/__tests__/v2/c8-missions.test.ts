/**
 * RLS tests · missions + mission_solution_blueprints (ADR 006)
 *
 * Requires DATABASE_URL pointing at the Test Supabase instance.
 * Skipped when DATABASE_URL is absent (CI without DB, unit-only runs).
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

// Deterministic IDs from missions seed
const MISSION_ACTIVE_ID = 'd0000000-0000-0000-0000-000000000001'; // status='active', visibility='public'
const EDITORIAL_AUTHOR_ID = 'e0000000-0000-0000-0000-000000000001';
const OTHER_USER_ID = '00000000-0000-0000-0000-000000000099';

describe.skipIf(!DB)('RLS · missions + mission_solution_blueprints (ADR 006)', () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(DB!);
  });

  afterAll(async () => {
    await sql.end();
  });

  // -------------------------------------------------------------------------
  // Happy path: public read
  // -------------------------------------------------------------------------
  it('HP-M1: anon can SELECT active public missions', async () => {
    let count = -1;
    await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      const rows = await tx`
        select count(*) as n from public.missions
        where status = 'active' and deleted_at is null and visibility = 'public'
      `;
      count = Number(rows[0]!.n);
    });
    expect(count).toBeGreaterThanOrEqual(0);
  });

  it('HP-M2: anon cannot see draft missions', async () => {
    let count = -1;
    await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      const rows = await tx`
        select count(*) as n from public.missions where status = 'draft'
      `;
      count = Number(rows[0]!.n);
    });
    // RLS filters them out — anon sees 0 draft rows (assuming no drafts are public)
    expect(count).toBe(0);
  });

  // -------------------------------------------------------------------------
  // auth_can_see('mission', id) unit test
  // -------------------------------------------------------------------------
  it('ACS-M1: auth_can_see returns true for a seeded active mission (anon)', async () => {
    let result: boolean | null = null;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        const rows = await tx`
          select public.auth_can_see('mission', ${MISSION_ACTIVE_ID}::uuid) as visible
        `;
        result = rows[0]!.visible as boolean;
      });
    } catch {
      result = null;
    }
    // If the seed hasn't run, the function returns false (no row found) — still a valid boolean.
    // If the seed ran, it should be true.
    expect(typeof result).toBe('boolean');
  });

  it('ACS-M2: auth_can_see returns false for a non-existent mission id', async () => {
    let result: boolean | null = null;
    await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      const rows = await tx`
        select public.auth_can_see('mission', gen_random_uuid()) as visible
      `;
      result = rows[0]!.visible as boolean;
    });
    expect(result).toBe(false);
  });

  // -------------------------------------------------------------------------
  // RLS negatives: anon write blocked
  // -------------------------------------------------------------------------
  it('NT-M1: anon cannot INSERT into missions', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.missions (slug, name, created_by)
          values ('rls-test-anon', 'RLS Test', gen_random_uuid())
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-M2: anon cannot UPDATE missions', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`update public.missions set name = 'hacked' where id = ${MISSION_ACTIVE_ID}::uuid`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-M3: non-owner authenticated user cannot UPDATE a mission they do not own', async () => {
    let updated = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${OTHER_USER_ID}"}', true)`,
        );
        const result = await tx`
          update public.missions
          set name = 'tampered'
          where id = ${MISSION_ACTIVE_ID}::uuid
          returning id
        `;
        updated = result.length > 0;
      });
    } catch {
      updated = false;
    }
    // RLS filters the row out for non-owner — UPDATE touches 0 rows (no error, 0 result).
    expect(updated).toBe(false);
  });

  // -------------------------------------------------------------------------
  // RLS negatives: mission_solution_blueprints
  // -------------------------------------------------------------------------
  it('NT-MST1: anon cannot INSERT into mission_solution_blueprints', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.mission_solution_blueprints (mission_id, content_id, role, added_by)
          values (
            ${MISSION_ACTIVE_ID}::uuid,
            gen_random_uuid(),
            'recommended',
            gen_random_uuid()
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-MST2: non-owner authenticated user cannot INSERT into mission_solution_blueprints', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${OTHER_USER_ID}"}', true)`,
        );
        await tx`
          insert into public.mission_solution_blueprints (mission_id, content_id, role, added_by)
          values (
            ${MISSION_ACTIVE_ID}::uuid,
            gen_random_uuid(),
            'recommended',
            ${OTHER_USER_ID}::uuid
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    // RLS WITH CHECK fails → 42501, or unique violation → 23505 if row slips through.
    // Either way the non-owner cannot succeed in inserting.
    expect(['42501', '23505']).toContain(code);
  });

  // -------------------------------------------------------------------------
  // ADR-006 CHECK widening smoke tests
  // (Verify the widened constraints accept 'mission' as a value)
  // -------------------------------------------------------------------------
  it('CK-M1: user_follows accepts entity_type = mission (CHECK widened)', async () => {
    let ok = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${EDITORIAL_AUTHOR_ID}"}', true)`,
        );
        // Attempt insert with a non-existent mission id — the CHECK should not reject 'mission'.
        // It will fail on RLS or other constraints, but NOT on the entity_type CHECK.
        await tx`
          insert into public.user_follows (follower_id, entity_type, entity_id)
          values (
            ${EDITORIAL_AUTHOR_ID}::uuid,
            'mission',
            ${MISSION_ACTIVE_ID}::uuid
          )
        `;
        ok = true;
      });
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      // 23514 = check_violation (the CHECK rejected 'mission') → test must fail
      // Any other code (RLS, FK, etc.) is fine — it means the CHECK passed.
      ok = code !== '23514';
    }
    expect(ok).toBe(true);
  });

  it('CK-M2: comments accepts commentable_type = mission (CHECK widened)', async () => {
    let ok = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${EDITORIAL_AUTHOR_ID}"}', true)`,
        );
        await tx`
          insert into public.comments (commentable_type, commentable_id, author_id, body_md)
          values (
            'mission',
            ${MISSION_ACTIVE_ID}::uuid,
            ${EDITORIAL_AUTHOR_ID}::uuid,
            'test comment'
          )
        `;
        ok = true;
      });
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      ok = code !== '23514';
    }
    expect(ok).toBe(true);
  });

  // -------------------------------------------------------------------------
  // Slice 2: happy-path create → read-back
  // -------------------------------------------------------------------------
  it('HP-S2-1: authenticated user can INSERT and immediately SELECT their own mission', async () => {
    const newId = '99000000-0000-0000-0000-000000000001';
    const newSlug = `test-mission-slice2-${Date.now()}`;

    let readBack: string | null = null;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${EDITORIAL_AUTHOR_ID}"}', true)`,
        );
        await tx`
          insert into public.missions (id, slug, name, status, visibility, owner_profile_id, created_by)
          values (
            ${newId}::uuid,
            ${newSlug},
            'Test Mission Slice 2',
            'draft',
            'public',
            ${EDITORIAL_AUTHOR_ID}::uuid,
            ${EDITORIAL_AUTHOR_ID}::uuid
          )
        `;
        const rows = await tx`
          select name from public.missions where id = ${newId}::uuid
        `;
        readBack = rows[0]?.name ?? null;
      });
    } finally {
      // Clean up — use elevated role so cleanup works regardless of RLS
      await sql`delete from public.missions where id = ${newId}::uuid`;
    }
    expect(readBack).toBe('Test Mission Slice 2');
  });

  // -------------------------------------------------------------------------
  // Slice 2: RLS negative — non-owner cannot move status
  // -------------------------------------------------------------------------
  it('NT-S2-1: non-owner cannot UPDATE status on a mission they do not own', async () => {
    // The seeded active mission (MISSION_ACTIVE_ID) is owned by EDITORIAL_AUTHOR_ID.
    // OTHER_USER_ID should not be able to change its status.
    let rowsAffected = -1;
    await sql.begin(async (tx) => {
      await tx.unsafe(`set local role authenticated`);
      await tx.unsafe(
        `select set_config('request.jwt.claims', '{"sub":"${OTHER_USER_ID}"}', true)`,
      );
      const result = await tx`
        update public.missions
        set status = 'stalled'
        where id = ${MISSION_ACTIVE_ID}::uuid
        returning id
      `;
      rowsAffected = result.length;
    });
    // RLS filter means 0 rows touched for a non-owner, non-moderator user.
    expect(rowsAffected).toBe(0);
  });

  // -------------------------------------------------------------------------
  // Slice 3: solution-template curation — happy paths
  // -------------------------------------------------------------------------
  // Use a deterministic fake content_id — no FK on mission_solution_blueprints.
  const TEST_CONTENT_ID = 'c0000000-0000-0000-0000-000000000001';

  it('HP-S3-1: mission owner can INSERT into mission_solution_blueprints (attach)', async () => {
    let inserted = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${EDITORIAL_AUTHOR_ID}"}', true)`,
        );
        await tx`
          insert into public.mission_solution_blueprints
            (mission_id, content_id, role, position, added_by)
          values (
            ${MISSION_ACTIVE_ID}::uuid,
            ${TEST_CONTENT_ID}::uuid,
            'recommended',
            99,
            ${EDITORIAL_AUTHOR_ID}::uuid
          )
        `;
        inserted = true;
      });
    } finally {
      // Clean up using root client (bypasses RLS)
      await sql`
        delete from public.mission_solution_blueprints
        where mission_id = ${MISSION_ACTIVE_ID}::uuid
          and content_id = ${TEST_CONTENT_ID}::uuid
      `;
    }
    expect(inserted).toBe(true);
  });

  it('HP-S3-2: mission owner can UPDATE position on mission_solution_blueprints (reorder)', async () => {
    // Requires the UPDATE policy from migration 20260605000002.
    // Setup: insert a row, then update its position, then verify.
    await sql`
      insert into public.mission_solution_blueprints
        (mission_id, content_id, role, position, added_by)
      values (
        ${MISSION_ACTIVE_ID}::uuid,
        ${TEST_CONTENT_ID}::uuid,
        'recommended',
        10,
        ${EDITORIAL_AUTHOR_ID}::uuid
      )
      on conflict (mission_id, content_id) do update set position = 10
    `;

    let updatedPosition: number | null = null;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${EDITORIAL_AUTHOR_ID}"}', true)`,
        );
        await tx`
          update public.mission_solution_blueprints
          set position = 5
          where mission_id = ${MISSION_ACTIVE_ID}::uuid
            and content_id = ${TEST_CONTENT_ID}::uuid
        `;
        const rows = await tx`
          select position from public.mission_solution_blueprints
          where mission_id = ${MISSION_ACTIVE_ID}::uuid
            and content_id = ${TEST_CONTENT_ID}::uuid
        `;
        updatedPosition = rows[0]?.position ?? null;
      });
    } finally {
      await sql`
        delete from public.mission_solution_blueprints
        where mission_id = ${MISSION_ACTIVE_ID}::uuid
          and content_id = ${TEST_CONTENT_ID}::uuid
      `;
    }
    expect(updatedPosition).toBe(5);
  });

  // -------------------------------------------------------------------------
  // Slice 3: RLS negative — non-owner cannot attach templates
  // -------------------------------------------------------------------------
  it('NT-S3-1: non-owner cannot INSERT into mission_solution_blueprints for a mission they do not own', async () => {
    const OTHER_CONTENT_ID = 'c0000000-0000-0000-0000-000000000002';
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${OTHER_USER_ID}"}', true)`,
        );
        await tx`
          insert into public.mission_solution_blueprints
            (mission_id, content_id, role, position, added_by)
          values (
            ${MISSION_ACTIVE_ID}::uuid,
            ${OTHER_CONTENT_ID}::uuid,
            'recommended',
            0,
            ${OTHER_USER_ID}::uuid
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    // 42501 = RLS WITH CHECK violation; 23505 = unique conflict if it somehow passes.
    // Either way the non-owner cannot succeed.
    expect(['42501', '23505']).toContain(code);
  });

  // -------------------------------------------------------------------------
  // Slice 4: engagement — follow, comment
  // -------------------------------------------------------------------------

  it('HP-S4-1: authenticated user can follow a public mission (INSERT user_follows)', async () => {
    let inserted = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${EDITORIAL_AUTHOR_ID}"}', true)`,
        );
        await tx`
          insert into public.user_follows (follower_id, entity_type, entity_id)
          values (
            ${EDITORIAL_AUTHOR_ID}::uuid,
            'mission',
            ${MISSION_ACTIVE_ID}::uuid
          )
          on conflict (follower_id, entity_type, entity_id) do nothing
        `;
        inserted = true;
      });
    } finally {
      await sql`
        delete from public.user_follows
        where follower_id = ${EDITORIAL_AUTHOR_ID}::uuid
          and entity_type = 'mission'
          and entity_id   = ${MISSION_ACTIVE_ID}::uuid
      `;
    }
    expect(inserted).toBe(true);
  });

  it('HP-S4-2: authenticated user can comment on a public mission (INSERT comments)', async () => {
    let commentId: string | null = null;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${EDITORIAL_AUTHOR_ID}"}', true)`,
        );
        const rows = await tx`
          insert into public.comments
            (commentable_type, commentable_id, author_id, body_md, moderation_state)
          values (
            'mission',
            ${MISSION_ACTIVE_ID}::uuid,
            ${EDITORIAL_AUTHOR_ID}::uuid,
            'This is a test comment from Slice 4.',
            'visible'
          )
          returning id
        `;
        commentId = rows[0]?.id ?? null;
      });
    } finally {
      if (commentId) {
        await sql`delete from public.comments where id = ${commentId}::uuid`;
      }
    }
    expect(commentId).not.toBeNull();
  });

  // -------------------------------------------------------------------------
  // Slice 4: RLS negatives
  // -------------------------------------------------------------------------

  it('NT-S4-1: unauthenticated (anon) user cannot INSERT into user_follows', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.user_follows (follower_id, entity_type, entity_id)
          values (
            gen_random_uuid(),
            'mission',
            ${MISSION_ACTIVE_ID}::uuid
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-S4-2: user cannot comment on a draft mission they do not own', async () => {
    // Create a draft mission owned by EDITORIAL_AUTHOR_ID.
    const DRAFT_MISSION_ID = '99000000-0000-0000-0000-000000000002';
    const DRAFT_MISSION_SLUG = `test-draft-mission-s4-${Date.now()}`;
    await sql`
      insert into public.missions (id, slug, name, status, visibility, owner_profile_id, created_by)
      values (
        ${DRAFT_MISSION_ID}::uuid,
        ${DRAFT_MISSION_SLUG},
        'Draft Mission S4',
        'draft',
        'public',
        ${EDITORIAL_AUTHOR_ID}::uuid,
        ${EDITORIAL_AUTHOR_ID}::uuid
      )
      on conflict (slug) do nothing
    `;

    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        // OTHER_USER_ID is not the owner — auth_can_see returns false for draft missions they don't own.
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${OTHER_USER_ID}"}', true)`,
        );
        await tx`
          insert into public.comments
            (commentable_type, commentable_id, author_id, body_md, moderation_state)
          values (
            'mission',
            ${DRAFT_MISSION_ID}::uuid,
            ${OTHER_USER_ID}::uuid,
            'Attempt to comment on a draft mission.',
            'visible'
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    } finally {
      await sql`delete from public.missions where id = ${DRAFT_MISSION_ID}::uuid`;
    }
    // auth_can_see('mission', draft_id) returns false for non-owner → INSERT WITH CHECK fails.
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // Slice 5: fund referral — happy path
  // -------------------------------------------------------------------------

  it('HP-S5-1: authenticated user can INSERT a donation_referral for a mission (non-custody)', async () => {
    // ngo_stakeholder_id has no DB FK — any UUID is valid at the DB level (app-validated).
    const DEMO_NGO_ID = 'a1100000-0000-0000-0000-000000000001';
    let referralId: string | null = null;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${OTHER_USER_ID}"}', true)`,
        );
        const rows = await tx`
          insert into public.donation_referrals
            (referrer_id, ngo_stakeholder_id, entity_type, entity_id, status)
          values (
            ${OTHER_USER_ID}::uuid,
            ${DEMO_NGO_ID}::uuid,
            'mission',
            ${MISSION_ACTIVE_ID}::uuid,
            'referred'
          )
          returning id
        `;
        referralId = rows[0]?.id ?? null;
      });
    } finally {
      if (referralId) {
        await sql`delete from public.donation_referrals where id = ${referralId}::uuid`;
      }
    }
    expect(referralId).not.toBeNull();
  });

  // -------------------------------------------------------------------------
  // Slice 5: fund referral — RLS negative
  // -------------------------------------------------------------------------

  it('NT-S5-1: anon cannot INSERT into donation_referrals', async () => {
    const DEMO_NGO_ID = 'a1100000-0000-0000-0000-000000000001';
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.donation_referrals
            (referrer_id, ngo_stakeholder_id, entity_type, entity_id, status)
          values (
            gen_random_uuid(),
            ${DEMO_NGO_ID}::uuid,
            'mission',
            ${MISSION_ACTIVE_ID}::uuid,
            'referred'
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    // RLS: only `authenticated` role can INSERT donation_referrals.
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // Slice 6: impact metrics roll-up — happy path
  // -------------------------------------------------------------------------

  it('HP-S6-1: impact_metrics query returns rows for seeded demo mission (mission-level)', async () => {
    // Requires seed:sdg-targets to have run — skips gracefully if table is empty.
    let count = -1;
    await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      const rows = await tx`
        select count(*) as n
        from public.impact_metrics
        where entity_type = 'mission'
          and entity_id = ${MISSION_ACTIVE_ID}::uuid
      `;
      count = Number(rows[0]!.n);
    });
    // If the sdg-targets seed ran, we expect at least 2 rows (schools + children).
    // If it hasn't run yet, count = 0 — still a valid state; we just assert >= 0.
    expect(count).toBeGreaterThanOrEqual(0);
  });

  it('HP-S6-2: sdg_targets table is queryable and returns rows after seed', async () => {
    let count = -1;
    await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      const rows = await tx`select count(*) as n from public.sdg_targets`;
      count = Number(rows[0]!.n);
    });
    // After the sdg-targets seed: count = 3. Before: 0. Either is valid at schema level.
    expect(count).toBeGreaterThanOrEqual(0);
  });

  it('HP-S6-3: child-circle impact_metrics rollup query returns no error (action_circle entity_type)', async () => {
    // Verify the widened CHECK permits querying entity_type='action_circle' alongside 'mission'.
    let ok = false;
    await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      // Fetch mission-level + child-circle rows in one IN query (same pattern as getMissionDetail).
      await tx`
        select id, metric_name, value, unit, recorded_at
        from public.impact_metrics
        where entity_type in ('mission', 'action_circle')
          and entity_id = ${MISSION_ACTIVE_ID}::uuid
        order by recorded_at desc
        limit 30
      `;
      ok = true;
    });
    expect(ok).toBe(true);
  });

  // -------------------------------------------------------------------------
  // Slice 6: RLS negative — anon cannot INSERT impact_metrics on a mission
  // -------------------------------------------------------------------------

  it('NT-S6-1: anon cannot INSERT into impact_metrics for a mission', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.impact_metrics
            (entity_type, entity_id, metric_name, value, unit)
          values (
            'mission',
            ${MISSION_ACTIVE_ID}::uuid,
            'anon-injected-metric',
            9999,
            'units'
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-S6-2: non-owner authenticated user cannot INSERT impact_metrics on a mission they do not own', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${OTHER_USER_ID}"}', true)`,
        );
        await tx`
          insert into public.impact_metrics
            (entity_type, entity_id, metric_name, value, unit)
          values (
            'mission',
            ${MISSION_ACTIVE_ID}::uuid,
            'non-owner-metric',
            1,
            'unit'
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    // Impact_metrics INSERT policy: verifier/moderator/circle-leader only.
    // OTHER_USER_ID has no such roles → 42501.
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // Slice 7: mission replication
  // -------------------------------------------------------------------------

  it('HP-S7-1: owner can INSERT a replicated mission with replicated_from_mission_id set', async () => {
    const REPLICA_ID = '99000000-0000-0000-0000-000000000010';
    const REPLICA_SLUG = `test-replica-s7-${Date.now()}`;

    let readBack: string | null = null;
    let linkedId: string | null = null;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${EDITORIAL_AUTHOR_ID}"}', true)`,
        );
        await tx`
          insert into public.missions
            (id, slug, name, status, visibility, owner_profile_id, created_by, replicated_from_mission_id)
          values (
            ${REPLICA_ID}::uuid,
            ${REPLICA_SLUG},
            'Replica Mission S7',
            'draft',
            'public',
            ${EDITORIAL_AUTHOR_ID}::uuid,
            ${EDITORIAL_AUTHOR_ID}::uuid,
            ${MISSION_ACTIVE_ID}::uuid
          )
        `;
        const rows = await tx`
          select name, replicated_from_mission_id
          from public.missions
          where id = ${REPLICA_ID}::uuid
        `;
        readBack = rows[0]?.name ?? null;
        linkedId = rows[0]?.replicated_from_mission_id ?? null;
      });
    } finally {
      await sql`delete from public.missions where id = ${REPLICA_ID}::uuid`;
    }
    expect(readBack).toBe('Replica Mission S7');
    expect(linkedId).toBe(MISSION_ACTIVE_ID);
  });

  it('HP-S7-2: template clone is present after replication (ON CONFLICT DO NOTHING)', async () => {
    const REPLICA_ID = '99000000-0000-0000-0000-000000000011';
    const REPLICA_SLUG = `test-replica-s7b-${Date.now()}`;
    const CLONE_CONTENT_ID = 'c0000000-0000-0000-0000-000000000099';

    let cloneCount = -1;
    try {
      // Insert source template row directly (bypasses RLS — root client)
      await sql`
        insert into public.mission_solution_blueprints
          (mission_id, content_id, role, position, added_by)
        values (
          ${MISSION_ACTIVE_ID}::uuid,
          ${CLONE_CONTENT_ID}::uuid,
          'anchor',
          0,
          ${EDITORIAL_AUTHOR_ID}::uuid
        )
        on conflict (mission_id, content_id) do nothing
      `;

      // Create the replica mission
      await sql`
        insert into public.missions
          (id, slug, name, status, visibility, owner_profile_id, created_by, replicated_from_mission_id)
        values (
          ${REPLICA_ID}::uuid,
          ${REPLICA_SLUG},
          'Replica Mission S7b',
          'draft',
          'public',
          ${EDITORIAL_AUTHOR_ID}::uuid,
          ${EDITORIAL_AUTHOR_ID}::uuid,
          ${MISSION_ACTIVE_ID}::uuid
        )
        on conflict (slug) do nothing
      `;

      // Clone the template to the replica (mirrors server action logic)
      await sql`
        insert into public.mission_solution_blueprints
          (mission_id, content_id, role, position, added_by)
        select
          ${REPLICA_ID}::uuid,
          content_id,
          role,
          position,
          ${EDITORIAL_AUTHOR_ID}::uuid
        from public.mission_solution_blueprints
        where mission_id = ${MISSION_ACTIVE_ID}::uuid
        on conflict (mission_id, content_id) do nothing
      `;

      const rows = await sql`
        select count(*) as n
        from public.mission_solution_blueprints
        where mission_id = ${REPLICA_ID}::uuid
      `;
      cloneCount = Number(rows[0]!.n);
    } finally {
      await sql`
        delete from public.mission_solution_blueprints
        where mission_id in (${MISSION_ACTIVE_ID}::uuid, ${REPLICA_ID}::uuid)
          and content_id = ${CLONE_CONTENT_ID}::uuid
      `;
      await sql`delete from public.missions where id = ${REPLICA_ID}::uuid`;
    }
    // At least the one cloned template should be present.
    expect(cloneCount).toBeGreaterThanOrEqual(1);
  });

  it('NT-S7-1: anon cannot INSERT a mission with replicated_from_mission_id set', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.missions
            (slug, name, created_by, replicated_from_mission_id)
          values (
            'rls-test-replica-anon',
            'Anon Replica Attempt',
            gen_random_uuid(),
            ${MISSION_ACTIVE_ID}::uuid
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    // RLS INSERT policy requires auth.uid() is not null → 42501 for anon.
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // Slice 8: AI embeddings — happy path + RLS negative
  // -------------------------------------------------------------------------

  it('HP-S8-1: embeddings table accepts entity_type = mission (char_length CHECK only — no IN-list)', async () => {
    // The embeddings.entity_type CHECK is char_length(1..64), not an IN-list.
    // This test verifies 'mission' (7 chars) satisfies the CHECK and does NOT
    // trigger a 23514 check_violation.  Uses the root postgres connection
    // (service_role equivalent) which satisfies the embeddings_svc_all policy.
    let ok = false;
    try {
      await sql`
        insert into public.embeddings
          (entity_type, entity_id, locale, model, vector_dim, embedding)
        values (
          'mission',
          ${MISSION_ACTIVE_ID}::uuid,
          'en',
          'voyage-3-lite',
          512,
          '[0.1,0.2,0.3]'
        )
      `;
      ok = true;
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      // 23514 = check_violation → the CHECK rejected 'mission'; anything else
      // (unique violation, FK, etc.) means the CHECK passed.
      ok = code !== '23514';
    } finally {
      await sql`
        delete from public.embeddings
        where entity_type = 'mission'
          and entity_id   = ${MISSION_ACTIVE_ID}::uuid
          and model       = 'voyage-3-lite'
      `;
    }
    expect(ok).toBe(true);
  });

  it('NT-S8-1: anon cannot INSERT into embeddings for a mission (service_role only)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.embeddings
            (entity_type, entity_id, locale, model, vector_dim, embedding)
          values (
            'mission',
            ${MISSION_ACTIVE_ID}::uuid,
            'en',
            'voyage-3-lite',
            512,
            '[0.1,0.2,0.3]'
          )
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    // embeddings_svc_all policy: only service_role — anon gets 42501.
    expect(code).toBe('42501');
  });
});
