'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { blueprintPayoutReviewInput } from '@sevapremi/validators';

export type ReviewPayoutKycResult = { ok: true } | { ok: false; error: string };

// ---------------------------------------------------------------------------
// reviewPayoutKyc — content-admin activates (with a Razorpay linked-account id)
// or rejects (with a reason) a designer/NGO KYC submission. The write goes
// through the SECURITY DEFINER blueprint_payout_review_kyc RPC, which enforces
// is_content_admin() at the DB. No client write to the ledger (Hard Rule 3).
// ---------------------------------------------------------------------------
export async function reviewPayoutKyc(
  locale: string,
  rawInput: unknown,
): Promise<ReviewPayoutKycResult> {
  const parsed = blueprintPayoutReviewInput.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid review input.' };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, error: 'You must be signed in.' };
  }

  const { error } = await supabase.rpc('blueprint_payout_review_kyc', {
    p_account_id: data.account_id,
    p_decision: data.decision,
    p_razorpay_account_id: data.razorpay_account_id ?? null,
    p_rejection_reason: data.rejection_reason ?? null,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/${locale}/admin/blueprints/payouts`, 'page');
  return { ok: true };
}
