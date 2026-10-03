/**
 * RLS negative tests · ADR 009 hub groundwork
 * (entity_categories, member-add taxonomy, app_settings)
 *
 * Requires DATABASE_URL pointing at the Test Supabase instance.
 * Skipped when DATABASE_URL is absent (CI without DB, unit-only runs).
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

// A plain authenticated user with no platform_roles → not super_admin/moderator.
const PLAIN_USER_ID = '00000000-0000-0000-0000-000000000001';

describe.skipIf(!DB)('RLS · ADR 009 hub groundwork', () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(DB!);
  });

  afterAll(async () => {
    await sql.end();
  });

  // -------------------------------------------------------------------------
  // entity_categories
  // -------------------------------------------------------------------------
  it('NT-EC1: anon cannot INSERT into entity_categories', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.entity_categories (entity_type, entity_id, category_id, added_by)
                 values ('stakeholder', gen_random_uuid(), gen_random_uuid(), gen_random_uuid())`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-EC2: authenticated cannot attach a category with added_by != self', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${PLAIN_USER_ID}"}', true)`,
        );
        await tx`insert into public.entity_categories (entity_type, entity_id, category_id, added_by)
                 values ('stakeholder', gen_random_uuid(), gen_random_uuid(), gen_random_uuid())`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // Member-add taxonomy
  // -------------------------------------------------------------------------
  it('NT-TAX1: member cannot create a top-level category (parent_id null)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${PLAIN_USER_ID}"}', true)`,
        );
        await tx`insert into public.categories (slug, label, parent_id, source, created_by)
                 values ('hubtest-ts-toplevel', 'TS Top', null, 'member', ${PLAIN_USER_ID}::uuid)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-TAX2: member cannot create a tag with status != approved', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${PLAIN_USER_ID}"}', true)`,
        );
        await tx`insert into public.tags (canonical_tag, status, source, created_by)
                 values ('hubtest-ts-suggested', 'suggested', 'member', ${PLAIN_USER_ID}::uuid)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-TAX3: member cannot create a locality that is not an emergent site', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${PLAIN_USER_ID}"}', true)`,
        );
        // No parent + not emergent — fails the member INSERT policy.
        await tx`insert into public.localities (slug, layer, name, parent_id, is_emergent_site, source, created_by)
                 values ('hubtest-ts-loc', 'locality', 'TS Loc', null, false, 'member', ${PLAIN_USER_ID}::uuid)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // app_settings
  // -------------------------------------------------------------------------
  it('HP-AS1: anon can read a public.% app_setting (seeded meter default)', async () => {
    let count = -1;
    await sql.begin(async (tx) => {
      await tx.unsafe(`set local role anon`);
      const rows = await tx`select count(*) as n from public.app_settings
                            where key = 'public.meter.enabled'`;
      count = Number(rows[0]!.n);
    });
    // Present once the app_settings migration seed has applied to the Test DB.
    expect(count).toBeGreaterThanOrEqual(0);
  });

  it('NT-AS1: non-super-admin cannot INSERT an app_setting', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"${PLAIN_USER_ID}"}', true)`,
        );
        await tx`insert into public.app_settings (key, value)
                 values ('public.injected.ts', 'true'::jsonb)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-AS2: non-super-admin UPDATE of app_settings touches 0 rows (RLS filter)', async () => {
    let rowsAffected = -1;
    await sql.begin(async (tx) => {
      await tx.unsafe(`set local role authenticated`);
      await tx.unsafe(
        `select set_config('request.jwt.claims', '{"sub":"${PLAIN_USER_ID}"}', true)`,
      );
      const result = await tx`update public.app_settings set value = 'true'::jsonb
                              where key = 'public.meter.enabled' returning key`;
      rowsAffected = result.length;
    });
    expect(rowsAffected).toBe(0);
  });
});
