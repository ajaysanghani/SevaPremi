/**
 * Negative RLS tests for associating organisations with an action circle
 * (entity_stakeholders, entity_type='action_circle') after P3.10 Slice 4.
 * Confirms the SevaLeader gate is enforced at the DB, not just the app.
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage:
 *   E1  anon cannot INSERT an association
 *   E2  a non-leader member CANNOT INSERT an association
 *   E3  the circle leader CAN INSERT an association
 *   E4  a non-leader CANNOT DELETE the leader's association (no rows affected)
 *   E5  the circle leader CAN DELETE an association
 *   E6  a platform moderator (not a circle leader) CAN attach + detach
 *   E7  regression: entity_type='content' writes still follow the original rule
 *       (author of visible content can attach) — the policy rewrite didn't break it
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';

const LEADER = '0aa20000-0000-0000-0000-000000000001';
const MEMBER = '0aa20000-0000-0000-0000-000000000002'; // joined, not a leader
const MOD = '0aa20000-0000-0000-0000-000000000003'; // platform moderator, not a circle member
const CIRCLE = '0aa20000-0000-0000-0000-0000000000c1';
const ORG = '0aa20000-0000-0000-0000-0000000000e1';
const CONTENT = '0aa20000-0000-0000-0000-0000000000f1'; // MEMBER-authored public content (E7)

function asUser(tx: postgres.TransactionSql, userId: string) {
  return tx.unsafe(
    `set local role authenticated; set local "request.jwt.claims" = '{"sub":"${userId}","role":"authenticated"}';`,
  );
}

describe.skipIf(!DB)('RLS: entity_stakeholders × action_circle (leader gate)', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);

    await sql`insert into public.profiles (id, username) values (${LEADER}, 'p310-org-leader') on conflict do nothing`;
    await sql`insert into public.profiles (id, username) values (${MEMBER}, 'p310-org-member') on conflict do nothing`;
    await sql`insert into public.profiles (id, username) values (${MOD}, 'p310-org-mod') on conflict do nothing`;
    await sql`
      insert into public.platform_roles (user_id, role, granted_by)
      values (${MOD}, 'moderator', ${LEADER}) on conflict do nothing
    `;
    await sql`
      insert into public.content (id, type, slug, author_id, source_lang, visibility, moderation_state, tags_cache)
      values (${CONTENT}, 'problem', 'p310-org-content', ${MEMBER}, 'en', 'public', 'visible', '{}')
      on conflict (id) do nothing
    `;

    await sql`
      insert into public.action_circles (id, slug, name, visibility, status, is_open, changeleader_count, member_count, created_by)
      values (${CIRCLE}, 'p310-org-circle', 'P310 Org Circle', 'public', 'recruiting', true, 1, 2, ${LEADER})
      on conflict (id) do nothing
    `;
    await sql`
      insert into public.action_circle_members (circle_id, profile_id, role)
      values (${CIRCLE}, ${LEADER}, 'leader') on conflict do nothing
    `;
    await sql`
      insert into public.action_circle_members (circle_id, profile_id, role)
      values (${CIRCLE}, ${MEMBER}, 'contributor') on conflict do nothing
    `;
    await sql`
      insert into public.stakeholders (id, slug, name, kind)
      values (${ORG}, 'p310-org', 'P310 Test Org', 'ngo') on conflict (id) do nothing
    `;
    await sql`
      delete from public.entity_stakeholders
       where entity_type = 'action_circle' and entity_id = ${CIRCLE}
    `;
  });

  afterAll(async () => {
    await sql`delete from public.entity_stakeholders where entity_id in (${CIRCLE}, ${CONTENT})`;
    await sql`delete from public.action_circle_members where circle_id = ${CIRCLE}`;
    await sql`delete from public.action_circles where id = ${CIRCLE}`;
    await sql`delete from public.content where id = ${CONTENT}`;
    await sql`delete from public.platform_roles where user_id = ${MOD} and role = 'moderator'`;
    await sql`delete from public.stakeholders where id = ${ORG}`;
    await sql.end();
  });

  it('E1: anon cannot INSERT an association', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.entity_stakeholders (entity_type, entity_id, stakeholder_id, relation, added_by)
          values ('action_circle', ${CIRCLE}, ${ORG}, 'contributor', ${LEADER})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('E2: a non-leader member CANNOT INSERT an association', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, MEMBER);
        await tx`
          insert into public.entity_stakeholders (entity_type, entity_id, stakeholder_id, relation, added_by)
          values ('action_circle', ${CIRCLE}, ${ORG}, 'contributor', ${MEMBER})
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('E3: the circle leader CAN INSERT an association', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, LEADER);
      await tx`
        insert into public.entity_stakeholders (entity_type, entity_id, stakeholder_id, relation, added_by)
        values ('action_circle', ${CIRCLE}, ${ORG}, 'contributor', ${LEADER})
      `;
    });
    const rows = await sql`
      select 1 from public.entity_stakeholders
       where entity_type = 'action_circle' and entity_id = ${CIRCLE} and stakeholder_id = ${ORG}
    `;
    expect(rows).toHaveLength(1);
  });

  it('E4: a non-leader CANNOT DELETE the association', async () => {
    let affected = 0;
    await sql.begin(async (tx) => {
      await asUser(tx, MEMBER);
      const res = await tx`
        delete from public.entity_stakeholders
         where entity_type = 'action_circle' and entity_id = ${CIRCLE}
           and stakeholder_id = ${ORG} and relation = 'contributor'
      `;
      affected = res.count ?? 0;
    });
    expect(affected).toBe(0);
    const rows = await sql`
      select 1 from public.entity_stakeholders
       where entity_type = 'action_circle' and entity_id = ${CIRCLE} and stakeholder_id = ${ORG}
    `;
    expect(rows).toHaveLength(1);
  });

  it('E5: the circle leader CAN DELETE the association', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, LEADER);
      await tx`
        delete from public.entity_stakeholders
         where entity_type = 'action_circle' and entity_id = ${CIRCLE}
           and stakeholder_id = ${ORG} and relation = 'contributor'
      `;
    });
    const rows = await sql`
      select 1 from public.entity_stakeholders
       where entity_type = 'action_circle' and entity_id = ${CIRCLE} and stakeholder_id = ${ORG}
    `;
    expect(rows).toHaveLength(0);
  });

  it('E6: a platform moderator (not a circle leader) CAN attach + detach', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, MOD);
      await tx`
        insert into public.entity_stakeholders (entity_type, entity_id, stakeholder_id, relation, added_by)
        values ('action_circle', ${CIRCLE}, ${ORG}, 'supporter', ${MOD})
      `;
    });
    let rows = await sql`
      select 1 from public.entity_stakeholders
       where entity_type = 'action_circle' and entity_id = ${CIRCLE} and relation = 'supporter'
    `;
    expect(rows).toHaveLength(1);

    await sql.begin(async (tx) => {
      await asUser(tx, MOD);
      await tx`
        delete from public.entity_stakeholders
         where entity_type = 'action_circle' and entity_id = ${CIRCLE}
           and stakeholder_id = ${ORG} and relation = 'supporter'
      `;
    });
    rows = await sql`
      select 1 from public.entity_stakeholders
       where entity_type = 'action_circle' and entity_id = ${CIRCLE} and relation = 'supporter'
    `;
    expect(rows).toHaveLength(0);
  });

  it('E7: regression — content author CAN attach a stakeholder to their content', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, MEMBER);
      await tx`
        insert into public.entity_stakeholders (entity_type, entity_id, stakeholder_id, relation, added_by)
        values ('content', ${CONTENT}, ${ORG}, 'responsible', ${MEMBER})
      `;
    });
    const rows = await sql`
      select 1 from public.entity_stakeholders
       where entity_type = 'content' and entity_id = ${CONTENT} and stakeholder_id = ${ORG}
    `;
    expect(rows).toHaveLength(1);
  });
});
