/**
 * RLS negative tests · Clusters 7 & 8 · Stakeholders + Action Circles
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

describe.skipIf(!DB)('RLS · Clusters 7–8 · Stakeholders & Action Circles', () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(DB!);
  });

  afterAll(async () => {
    await sql.end();
  });

  // -------------------------------------------------------------------------
  // stakeholders
  // -------------------------------------------------------------------------
  it('NT-7a: anon can SELECT verified stakeholders (public read)', async () => {
    let succeeded = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`select count(*) from public.stakeholders where verified = true`;
        succeeded = true;
      });
    } catch {
      succeeded = false;
    }
    expect(succeeded).toBe(true);
  });

  it('NT-7b: anon cannot INSERT into stakeholders', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.stakeholders (slug, name, kind)
                 values ('test-ngo', 'Test NGO', 'ngo')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  // -------------------------------------------------------------------------
  // action_circles
  // -------------------------------------------------------------------------
  it('NT-8a: anon cannot INSERT into action_circles', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.action_circles (slug, name, created_by)
                 values ('test-circle', 'Test Circle', gen_random_uuid())`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-8b: authenticated INSERT into stage_transitions is denied (svc only)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`insert into public.stage_transitions (entity_type, entity_id, to_stage)
                 values ('content', gen_random_uuid(), 'ideas')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-8c: UPDATE on stage_transitions is denied (append-only)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`update public.stage_transitions set reason = 'tamper' where id = gen_random_uuid()`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-8d: anon cannot INSERT into subprojects', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.subprojects (circle_id, kind, name)
                 values (gen_random_uuid(), 'research', 'Test Subproject')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});
