/**
 * RLS negative tests · Clusters 11–13
 * Certificates · SevaLeader profiles · Saathi
 */
import { describe, it, expect } from 'vitest';
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
const sql = DB ? postgres(DB) : null;

// ---------------------------------------------------------------------------
// Cluster 11 · certificates
// ---------------------------------------------------------------------------
describe.skipIf(!DB)('RLS · Cluster 11 · certificates', () => {
  it('NT-11a: anon cannot INSERT certificate', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.certificates
            (kind, subject_type, subject_id, serial, verify_code)
          values
            ('volunteer','profile',gen_random_uuid(),'SER-X','VC-X')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-11b: authenticated user cannot INSERT certificate', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.certificates
            (kind, subject_type, subject_id, serial, verify_code)
          values
            ('volunteer','profile',gen_random_uuid(),'SER-Y','VC-Y')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-11c: authenticated user cannot UPDATE certificate', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`update public.certificates set kind = 'other' where false`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});

// ---------------------------------------------------------------------------
// Cluster 12 · sevaleader_profiles
// ---------------------------------------------------------------------------
describe.skipIf(!DB)('RLS · Cluster 12 · sevaleader_profiles', () => {
  it('NT-12a: anon cannot INSERT sevaleader_profile', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.sevaleader_profiles (profile_id)
          values (gen_random_uuid())
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-12b: authenticated user cannot INSERT sevaleader_profile', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.sevaleader_profiles (profile_id)
          values (gen_random_uuid())
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});

// ---------------------------------------------------------------------------
// Cluster 13 · saathi_assignments / seva_hours_ledger
// ---------------------------------------------------------------------------
describe.skipIf(!DB)('RLS · Cluster 13 · saathi_assignments', () => {
  it('NT-13a: anon cannot INSERT saathi_assignment', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.saathi_assignments
            (profile_id, locality_id, scope_layer, role)
          values
            (gen_random_uuid(), gen_random_uuid(), 'village', 'saathi')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-13b: authenticated user cannot INSERT saathi_assignment', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`
          insert into public.saathi_assignments
            (profile_id, locality_id, scope_layer, role)
          values
            (gen_random_uuid(), gen_random_uuid(), 'village', 'saathi')
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});

describe.skipIf(!DB)('RLS · Cluster 13 · seva_hours_ledger', () => {
  it('NT-13c: anon cannot INSERT seva_hours_ledger entry', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role anon`);
        await tx`
          insert into public.seva_hours_ledger
            (profile_id, kind, hours_earned)
          values
            (gen_random_uuid(), 'training', 2.0)
        `;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });

  it('NT-13d: authenticated user cannot UPDATE seva_hours_ledger', async () => {
    let code: string | undefined;
    try {
      await sql!.begin(async (tx) => {
        await tx.unsafe(`set local role authenticated`);
        await tx`update public.seva_hours_ledger set status = 'verified' where false`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('42501');
  });
});
