/**
 * RLS negative tests · Cluster 5 · Cross-cutting attachments
 * NT coverage: anon reactions insert, append-only revisions/moderation_actions,
 *              comment reply-to-reply guard, flags private.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

describe.skipIf(!DB)('RLS · Cluster 5 · Attachments', () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(DB!);
  });

  afterAll(async () => {
    await sql.end();
  });

  it('NT-5a: anon cannot INSERT reactions', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.reactions (entity_type, entity_id, user_id, kind)
                 values ('content', gen_random_uuid(), gen_random_uuid(), 'like')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-5b: authenticated INSERT into revisions is denied (service/trigger only)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`insert into public.revisions (entity_type, entity_id, editor_id)
                 values ('content', gen_random_uuid(),
                         '00000000-0000-0000-0000-000000000001')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-5c: UPDATE on moderation_actions is denied (append-only)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`update public.moderation_actions set reason = 'tamper' where moderator_id = auth.uid()`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-5d: anon cannot SELECT flags (private)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`select * from public.flags limit 1`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-5e: authenticated INSERT into share_attributions is denied (svc only)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`insert into public.share_attributions (share_event_id, ref_code)
                 values (gen_random_uuid(), 'REFTEST001')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-5f: UPDATE on share_events is denied (append-only)', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`update public.share_events set channel = 'tamper'
                 where user_id = '00000000-0000-0000-0000-000000000001'`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});
