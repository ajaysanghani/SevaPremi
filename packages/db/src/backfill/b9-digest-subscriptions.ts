/**
 * B9 · locality_digest_subscribers → digest_subscriptions
 *
 * v2 digest_subscriptions has no `frequency` column (dropped in redesign).
 * tier defaults to 'free'. unsubscribe_token is NOT NULL — generate a
 * fallback UUID when the P1 row has null.
 *
 * Idempotent: ON CONFLICT (email, locality_id) DO NOTHING.
 */
import { randomUUID } from 'crypto';
import postgres from 'postgres';

const DB = process.env['DATABASE_URL'];
if (!DB) {
  console.error('DATABASE_URL not set');
  process.exit(1);
}
const sql = postgres(DB);

async function run() {
  console.log('[B9] Starting digest_subscriptions backfill from locality_digest_subscribers...');

  // P1 locality_digest_subscribers has no frequency/razorpay_order_id/razorpay_payment_id;
  // those columns were added in v2. Select only what exists; default the rest.
  const rows = await sql<
    {
      id: string;
      email: string;
      locality_id: string;
      unsubscribe_token: string | null;
      created_at: string;
    }[]
  >`
    select id, email, locality_id, unsubscribe_token, created_at
    from public.locality_digest_subscribers
  `;
  console.log(`[B9] Found ${rows.length} locality_digest_subscribers rows`);

  let inserted = 0;
  for (const row of rows) {
    const token = row.unsubscribe_token ?? randomUUID();
    await sql`
      insert into public.digest_subscriptions (
        id, email, locality_id, tier,
        unsubscribe_token,
        created_at
      ) values (
        ${row.id}::uuid, ${row.email}, ${row.locality_id}::uuid,
        'free',
        ${token},
        ${row.created_at}
      )
      on conflict (email, locality_id) do nothing
    `;
    inserted++;
  }

  console.log(`[B9] Done. Inserted: ${inserted}`);
  await sql.end();
}

run().catch((err) => {
  console.error('[B9] Fatal:', err);
  process.exit(1);
});
