'use server';

import { createClient, createAdminClient } from '@/lib/supabase/server';
import { subscribeLocalityDigestSchema } from '@sevapremi/validators';
import { track } from '@sevapremi/analytics';

export type SubscribeResult = { ok: true } | { ok: false; error: string; field?: string };

export type UnsubscribeResult = { ok: boolean; error?: string };

export async function subscribeLocalityDigest(input: unknown): Promise<SubscribeResult> {
  const parsed = subscribeLocalityDigestSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.errors[0];
    return {
      ok: false,
      error: first?.message ?? 'Invalid input.',
      field: String(first?.path[0] ?? ''),
    };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const admin = await createAdminClient();
  const { error } = await admin.from('locality_digest_subscribers').insert({
    email: data.email,
    locality_id: data.locality_id || null,
    locale: data.locale,
    user_id: user?.id ?? null,
    razorpay_plan_id: 'free_v1',
    consent_marketing: data.consent_marketing,
    status: 'active',
  });

  if (error) {
    if (error.code === '23505') {
      return { ok: false, error: 'This email is already subscribed for that locality.' };
    }
    return { ok: false, error: 'Could not subscribe. Please try again.' };
  }

  void track({
    event: 'locality_digest_subscribed',
    locale: data.locale,
    entity_type: 'locality_digest',
    entity_id: (data.locality_id || null) ?? 'global',
    stage: 'awareness',
    viewer_personas: [],
    locality_id: data.locality_id,
    consent_marketing: data.consent_marketing,
  });

  return { ok: true };
}
