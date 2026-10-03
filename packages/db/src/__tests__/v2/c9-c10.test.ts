/**
 * RLS negative tests · Clusters 9 & 10 · Local Circles + Events
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;

describe.skipIf(!DB)('RLS · Clusters 9–10 · Local Circles & Events', () => {
  let sql: postgres.Sql;

  beforeAll(() => {
    sql = postgres(DB!);
  });

  afterAll(async () => {
    await sql.end();
  });

  it('NT-9a: anon cannot INSERT into local_circles', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.local_circles (slug, name, locality_id, created_by)
                 values ('test-lc', 'Test LC', gen_random_uuid(), gen_random_uuid())`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-9b: anon can SELECT local_circles (public)', async () => {
    let succeeded = false;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`select count(*) from public.local_circles`;
        succeeded = true;
      });
    } catch {
      succeeded = false;
    }
    expect(succeeded).toBe(true);
  });

  it('NT-9c: anon cannot INSERT into meeting_places', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.meeting_places (name, added_by)
                 values ('Test Hall', gen_random_uuid())`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-10a: anon cannot INSERT into events', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`insert into public.events (slug, title, host_id, starts_at)
                 values ('test-evt', 'Test Event', gen_random_uuid(), now())`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-10b: user cannot RSVP to an event they do not own on behalf of another', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx.unsafe(
          `select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true)`,
        );
        await tx`insert into public.event_rsvps (event_id, profile_id)
                 values (gen_random_uuid(), '00000000-0000-0000-0000-000000000002')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-10c: anon cannot DELETE event_rsvps', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`delete from public.event_rsvps where id = gen_random_uuid()`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});
