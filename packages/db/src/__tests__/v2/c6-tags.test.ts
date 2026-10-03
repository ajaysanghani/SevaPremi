/**
 * RLS negative tests · Cluster 6 · Tags & categories
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

describe.skipIf(!DB)('RLS · Cluster 6 · Tags & categories', () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(DB!);
  });

  afterAll(async () => {
    await sql.end();
  });

  it('NT-6a: anon can SELECT tags (public read)', async () => {
    let succeeded = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`select count(*) from public.tags`;
        succeeded = true;
      });
    } catch {
      succeeded = false;
    }
    expect(succeeded).toBe(true);
  });

  it('NT-6b: authenticated non-moderator cannot UPDATE a tag', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`update public.tags set status = 'approved'
                 where canonical_tag = 'any-tag'`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-6c: anon cannot INSERT into categories', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.categories (slug, label)
                 values ('test-cat', 'Test Category')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-6d: authenticated non-moderator cannot INSERT into categories', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`insert into public.categories (slug, label)
                 values ('test-cat-2', 'Test Category 2')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-6e: anon cannot INSERT into entity_tags', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.entity_tags (entity_type, entity_id, tag_id, added_by)
                 values ('content', gen_random_uuid(), gen_random_uuid(), gen_random_uuid())`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});
