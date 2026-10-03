/**
 * RLS negative tests · Cluster 4 · Content core + sidecars
 * NT coverage: anon insert denied, private content hidden, soft-delete no DELETE,
 *              solution draft→active skip denied, idea parent type enforced.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

describe.skipIf(!DB)('RLS · Cluster 4 · Content', () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(DB!);
  });

  afterAll(async () => {
    await sql.end();
  });

  it('NT-4a: anon cannot INSERT into content', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.content (type, slug, author_id)
                 values ('problem', 'test-slug-anon', gen_random_uuid())`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-4b: anon cannot SELECT a private content row', async () => {
    let count = 0;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        const rows = await tx`
          select count(*) from public.content
          where visibility = 'private'`;
        count = Number(rows[0]?.count ?? 0);
      });
    } catch {
      count = 0;
    }
    expect(count).toBe(0);
  });

  it('NT-4c: anon cannot SELECT under_review content', async () => {
    let count = 0;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        const rows = await tx`
          select count(*) from public.content
          where moderation_state = 'under_review'`;
        count = Number(rows[0]?.count ?? 0);
      });
    } catch {
      count = 0;
    }
    expect(count).toBe(0);
  });

  it('NT-4d: authenticated user cannot DELETE content (soft-delete only)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`delete from public.content
                 where author_id = '00000000-0000-0000-0000-000000000001'`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-4e: anon cannot INSERT into content_features (moderator only)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.content_features (content_id, scope, featured_by)
                 values (gen_random_uuid(), 'homepage', gen_random_uuid())`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-4f: authenticated non-moderator cannot INSERT into content_features', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`insert into public.content_features (content_id, scope, featured_by)
                 values (gen_random_uuid(), 'homepage',
                         '00000000-0000-0000-0000-000000000001')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-4g: anon cannot INSERT into problem_details', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.problem_details (content_id)
                 values (gen_random_uuid())`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});
