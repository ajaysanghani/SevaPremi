/**
 * RLS + RPC tests for P3.12 Slice 5 — blueprint payout / KYC onboarding.
 *
 * Requires DATABASE_URL pointing at the SevaPremi-Test Supabase instance.
 * Skipped automatically in CI (no DATABASE_URL); run locally with:
 *   DATABASE_URL=<test-url> pnpm --filter @sevapremi/db test
 *
 * Coverage (P-series UUIDs, isolated from other suites):
 *   P1  designer submits own KYC via RPC → row is 'under_review' (happy path)
 *   P2  non-owner cannot submit KYC for someone else's designer account (42501)
 *   P3  direct INSERT into razorpay_linked_accounts is denied (no write policy)
 *   P4  a non-owner authenticated user cannot SELECT the designer's row (RLS)
 *   P5  payee is NOT payable before activation; assert_payee_payable raises
 *   P6  non-admin cannot review KYC (42501)
 *   P7  content-admin activates → kyc_status='activated', payee becomes payable
 *   P8  admin reads via _safe view → pan_last4 / bank_account_last4 are redacted
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import postgres from 'postgres';

const DB = process.env.DATABASE_URL;
const INSUFFICIENT_PRIVILEGE = '42501';

const DESIGNER = '0bb50000-0000-0000-0000-000000000001'; // owns a designer payout account
const OUTSIDER = '0bb50000-0000-0000-0000-000000000002'; // unrelated member
const ADMIN = '0bb50000-0000-0000-0000-000000000003'; // content_admin

async function ensureProfile(sql: postgres.Sql, id: string, username: string) {
  await sql`insert into public.profiles (id, username) values (${id}, ${username})
            on conflict do nothing`;
}

function asUser(tx: postgres.TransactionSql, userId: string) {
  return tx.unsafe(
    `set local role authenticated; set local "request.jwt.claims" = '{"sub":"${userId}","role":"authenticated"}';`,
  );
}

describe.skipIf(!DB)('RLS/RPC: blueprint payout KYC', () => {
  let sql: postgres.Sql;

  beforeAll(async () => {
    sql = postgres(DB!);
    await ensureProfile(sql, DESIGNER, 'p312-payout-designer');
    await ensureProfile(sql, OUTSIDER, 'p312-payout-outsider');
    await ensureProfile(sql, ADMIN, 'p312-payout-admin');

    // Grant content_admin to ADMIN.
    await sql`
      insert into public.platform_roles (user_id, role, granted_by)
      values (${ADMIN}, 'content_admin', ${ADMIN})
      on conflict do nothing
    `;

    // Clean any prior run.
    await sql`delete from public.razorpay_linked_accounts
              where owner_kind = 'designer' and owner_id = ${DESIGNER}`;
  });

  afterAll(async () => {
    await sql`delete from public.razorpay_linked_accounts
              where owner_kind = 'designer' and owner_id = ${DESIGNER}`;
    await sql`delete from public.platform_roles where user_id = ${ADMIN} and role = 'content_admin'`;
    await sql.end();
  });

  it('P1: designer submits own KYC → under_review', async () => {
    await sql.begin(async (tx) => {
      await asUser(tx, DESIGNER);
      await tx`select public.blueprint_payout_submit_kyc(
        'designer', ${DESIGNER}::uuid, 'Asha Devi', '234F', '6789', 'HDFC0001234')`;
    });

    const rows = await sql<{ kyc_status: string; status: string }[]>`
      select kyc_status, status from public.razorpay_linked_accounts
      where owner_kind = 'designer' and owner_id = ${DESIGNER}`;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.kyc_status).toBe('under_review');
  });

  it('P2: non-owner cannot submit KYC for the designer account', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, OUTSIDER);
        await tx`select public.blueprint_payout_submit_kyc(
          'designer', ${DESIGNER}::uuid, 'Mallory', '999Z', '0000', 'HDFC0001234')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('P3: direct INSERT into razorpay_linked_accounts is denied', async () => {
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, DESIGNER);
        await tx`insert into public.razorpay_linked_accounts (owner_kind, owner_id, kyc_status)
                 values ('designer', ${DESIGNER}, 'activated')`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('P4: a non-owner authenticated user cannot SELECT the designer row', async () => {
    const rows = await sql.begin(async (tx) => {
      await asUser(tx, OUTSIDER);
      return tx<{ id: string }[]>`
        select id from public.razorpay_linked_accounts
        where owner_kind = 'designer' and owner_id = ${DESIGNER}`;
    });
    expect(rows).toHaveLength(0);
  });

  it('P5: payee is not payable before activation; assert raises', async () => {
    const beforeRows = await sql<{ payable: boolean }[]>`
      select public.blueprint_payee_payable('designer', ${DESIGNER}::uuid) as payable`;
    expect(beforeRows[0]?.payable).toBe(false);

    let code: string | undefined;
    try {
      await sql`select public.blueprint_assert_payee_payable('designer', ${DESIGNER}::uuid)`;
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe('P0001');
  });

  it('P6: non-admin cannot review KYC', async () => {
    const accountId = await accountIdFor(sql, DESIGNER);
    let code: string | undefined;
    try {
      await sql.begin(async (tx) => {
        await asUser(tx, OUTSIDER);
        await tx`select public.blueprint_payout_review_kyc(
          ${accountId}::uuid, 'activated', 'acc_TEST123', null)`;
      });
    } catch (err: unknown) {
      code = (err as { code?: string }).code;
    }
    expect(code).toBe(INSUFFICIENT_PRIVILEGE);
  });

  it('P7: content-admin activates → payable', async () => {
    const accountId = await accountIdFor(sql, DESIGNER);
    await sql.begin(async (tx) => {
      await asUser(tx, ADMIN);
      await tx`select public.blueprint_payout_review_kyc(
        ${accountId}::uuid, 'activated', 'acc_TEST123', null)`;
    });

    const rows = await sql<{ kyc_status: string }[]>`
      select kyc_status from public.razorpay_linked_accounts where id = ${accountId}`;
    expect(rows[0]?.kyc_status).toBe('activated');

    const afterRows = await sql<{ payable: boolean }[]>`
      select public.blueprint_payee_payable('designer', ${DESIGNER}::uuid) as payable`;
    expect(afterRows[0]?.payable).toBe(true);
  });

  it('P8: admin reads _safe view with redacted last4', async () => {
    const accountId = await accountIdFor(sql, DESIGNER);
    const rows = await sql.begin(async (tx) => {
      await asUser(tx, ADMIN);
      return tx<{ pan_last4: string | null; bank_account_last4: string | null }[]>`
        select pan_last4, bank_account_last4
        from public.razorpay_linked_accounts_safe where id = ${accountId}`;
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.pan_last4).toBe('XXXX');
    expect(rows[0]?.bank_account_last4).toBe('XXXX');
  });
});

async function accountIdFor(sql: postgres.Sql, ownerId: string): Promise<string> {
  const rows = await sql<{ id: string }[]>`
    select id from public.razorpay_linked_accounts
    where owner_kind = 'designer' and owner_id = ${ownerId}`;
  return rows[0]!.id;
}
