/**
 * P3.9.5 pilot seed — a minimal, real Sahayog Bazaar chain so prepaid checkout can be
 * tested end-to-end: one approved EcoMerchant, two active products (solar lantern
 * ₹1500, bamboo toothbrush ₹99), a Borivali East SevaKendra serving pincode
 * 400066, and stock (10 lanterns, 100 toothbrushes).
 *
 * Owner/operator = the founder account (ajay@10xgrowth.com), so the same login can
 * run /admin/sahayog-bazaar, /sahayog-bazaar/merchant and /sahayog-bazaar/kendra. Also grants that
 * account unit_admin_sevashop (the carried-over admin-role op).
 *
 * NOT seeded: the Razorpay linked account (razorpay_linked_accounts). That needs a
 * REAL test `acc_…` id from Razorpay Route — without it, checkout correctly refuses
 * at the payout gate. Add it after creating a test linked account.
 *
 * Idempotent: deterministic UUIDs + ON CONFLICT DO NOTHING; stock ledger guarded by
 * NOT EXISTS so re-runs don't double-count.
 *
 * Run:
 *   pnpm --filter @sevapremi/db seed:sevashop-pilot        (Test)
 *   pnpm --filter @sevapremi/db seed:sevashop-pilot:live   (Live)
 */

import postgres from 'postgres';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const SEED_NAME = 'sevashop-pilot-v1';

const MERCHANT_ID = '11110000-0000-4000-8000-000000000001';
const AGREEMENT_ID = '11110000-0000-4000-8000-0000000000a1';
const LANTERN_ID = '11110000-0000-4000-8000-0000000000b1';
const TOOTHBRUSH_ID = '11110000-0000-4000-8000-0000000000b2';
const KENDRA_ID = '11110000-0000-4000-8000-0000000000c1';
const SERVICE_ID = '11110000-0000-4000-8000-0000000000d1';

const PRODUCTS = [
  {
    id: LANTERN_ID,
    slug: 'pilot-solar-lantern',
    title: 'Solar Lantern',
    kind: 'handicraft',
    price_paise: 150000, // ₹1,500
    qty: 10,
    desc: 'A rechargeable solar LED lantern — bright, long-lasting, off-grid friendly.',
  },
  {
    id: TOOTHBRUSH_ID,
    slug: 'pilot-bamboo-toothbrush',
    title: 'Bamboo Toothbrush',
    kind: 'personal-care',
    price_paise: 9900, // ₹99
    qty: 100,
    desc: 'Biodegradable bamboo-handle toothbrush with soft bristles. Plastic-free.',
  },
] as const;

const IS_LIVE = process.env.SEED_LIVE === '1';
const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) throw new Error('DATABASE_URL not set');

const sql = postgres(DB_URL, { max: 1 });
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST_DIR = path.join(__dirname, '.executed');

async function main() {
  console.log(`[${SEED_NAME}] env=${IS_LIVE ? 'live' : 'test'}`);

  // Resolve the owner/operator: founder account, else a super_admin, else first user.
  const [owner] = await sql<{ id: string }[]>`
    select coalesce(
      (select id from auth.users where lower(email) = 'ajay@10xgrowth.com' limit 1),
      (select user_id from public.platform_roles where role = 'super_admin' limit 1),
      (select id from public.profiles order by created_at limit 1)
    ) as id
  `;
  if (!owner?.id) throw new Error('No owner profile found to attach the pilot to.');
  const ownerId = owner.id;
  console.log(`  owner/operator = ${ownerId}`);

  // Admin role so /admin/sahayog-bazaar works for this account.
  await sql`
    insert into public.platform_roles (user_id, role, granted_by)
    values (${ownerId}, 'unit_admin_sevashop', ${ownerId})
    on conflict do nothing
  `;

  // Merchant (approved + verified).
  await sql`
    insert into public.merchants
      (id, slug, owner_profile_id, display_name, description_md, eco_credentials,
       status, verified, verified_by, verified_at, created_by)
    values
      (${MERCHANT_ID}, 'borivali-eco-merchant', ${ownerId}, 'Borivali EcoMerchant',
       'Pilot EcoMerchant for Sahayog Bazaar checkout testing.', 'Pilot — eco-vetted goods.',
       'approved', true, ${ownerId}, now(), ${ownerId})
    on conflict (slug) do nothing
  `;

  // Active consignment agreement (10% commission).
  await sql`
    insert into public.merchant_agreements
      (id, merchant_id, terms_kind, commission_pct, payout_cadence, status, created_by)
    values
      (${AGREEMENT_ID}, ${MERCHANT_ID}, 'consignment', 10.00, 'weekly', 'active', ${ownerId})
    on conflict (id) do nothing
  `;

  // SevaKendra — Borivali East (active, operated by owner).
  await sql`
    insert into public.kendras
      (id, slug, name, steward_profile_id, status, activated_at, is_physical, created_by)
    values
      (${KENDRA_ID}, 'borivali-east', 'SevaKendra Borivali East', ${ownerId},
       'active', now(), true, ${ownerId})
    on conflict (slug) do nothing
  `;

  // Serviceability — pincode 400066 (₹30 delivery, free over ₹2000, ~120 min).
  await sql`
    insert into public.kendra_serviceability
      (id, kendra_id, pincode, delivery_fee_paise, free_above_paise, eta_minutes, is_active)
    values
      (${SERVICE_ID}, ${KENDRA_ID}, '400066', 3000, 200000, 120, true)
    on conflict (id) do nothing
  `;

  for (const p of PRODUCTS) {
    await sql`
      insert into public.sevashop_products
        (id, slug, merchant_id, title, description_md, product_kind_slug,
         price_paise, mrp_paise, unit, tax_rate_bps, status, created_by)
      values
        (${p.id}, ${p.slug}, ${MERCHANT_ID}, ${p.title}, ${p.desc}, ${p.kind},
         ${p.price_paise}, ${p.price_paise}, 'each', 0, 'active', ${ownerId})
      on conflict (slug) do nothing
    `;

    // Inventory at the Kendra (consignment → ownership 'merchant').
    await sql`
      insert into public.kendra_inventory
        (kendra_id, product_id, merchant_id, agreement_id, qty_on_hand, qty_reserved, ownership)
      values
        (${KENDRA_ID}, ${p.id}, ${MERCHANT_ID}, ${AGREEMENT_ID}, ${p.qty}, 0, 'merchant')
      on conflict (kendra_id, product_id, merchant_id) do nothing
    `;

    // Opening stock ledger row (guarded so re-runs don't double-count).
    await sql`
      insert into public.kendra_stock_ledger
        (kendra_id, product_id, merchant_id, delta, reason, ref_type, balance_after, created_by)
      select ${KENDRA_ID}, ${p.id}, ${MERCHANT_ID}, ${p.qty}, 'goods_receipt', 'seed', ${p.qty}, ${ownerId}
      where not exists (
        select 1 from public.kendra_stock_ledger
        where kendra_id = ${KENDRA_ID} and product_id = ${p.id} and reason = 'goods_receipt'
      )
    `;
    console.log(`  ✓ ${p.title} — ₹${(p.price_paise / 100).toFixed(0)}, stock ${p.qty}`);
  }

  console.log(`[${SEED_NAME}] pilot ready (Borivali East · 400066). Linked account NOT seeded.`);

  const gitSha = (() => {
    try {
      return execSync('git rev-parse --short HEAD', { stdio: ['pipe', 'pipe', 'pipe'] })
        .toString()
        .trim();
    } catch {
      return 'unknown';
    }
  })();

  fs.mkdirSync(MANIFEST_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(MANIFEST_DIR, `${SEED_NAME}.${IS_LIVE ? 'live' : 'test'}.${gitSha}.json`),
    JSON.stringify({ seed: SEED_NAME, env: IS_LIVE ? 'live' : 'test', sha: gitSha }),
  );

  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
