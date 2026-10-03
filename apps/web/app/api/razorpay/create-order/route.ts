import { NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { createClient } from '@/lib/supabase/server';

const BASE_TIER_ID = 'f0000000-0000-0000-0000-000000000001';
const BASE_PRICE_PAISE = 36500;

export async function POST() {
  const rzp = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID ?? '',
    key_secret: process.env.RAZORPAY_KEY_SECRET ?? '',
  });

  // Auth — must be signed in to purchase
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Block double-purchase: check for active subscription
  const now = new Date().toISOString();
  const { data: existing } = await supabase
    .from('subscriptions')
    .select('id')
    .eq('profile_id', user.id)
    .eq('tier_id', BASE_TIER_ID)
    .eq('status', 'active')
    .gt('current_period_end', now)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ error: 'Already subscribed.' }, { status: 409 });
  }

  try {
    const order = await rzp.orders.create({
      amount: BASE_PRICE_PAISE,
      currency: 'INR',
      receipt: `mem_${user.id.slice(0, 8)}_${Date.now()}`,
      notes: { profile_id: user.id, tier_id: BASE_TIER_ID },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error('[razorpay/create-order]', err);
    return NextResponse.json({ error: 'Could not create order.' }, { status: 500 });
  }
}
