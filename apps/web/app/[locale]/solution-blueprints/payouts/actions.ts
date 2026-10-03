'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { blueprintPayoutKycInput } from '@sevapremi/validators';

export type SubmitPayoutKycResult = { ok: true } | { ok: false; error: string };

// ---------------------------------------------------------------------------
// submitPayoutKyc — a designer (own account) or an NGO steward submits KYC.
//
// The write goes through the SECURITY DEFINER blueprint_payout_submit_kyc RPC,
// which re-checks authorisation (designer → owner is the caller; ngo → caller
// registered that verified NGO) and the field formats. No client write to the
// razorpay_linked_accounts ledger (Hard Rule 3).
// ---------------------------------------------------------------------------
export async function submitPayoutKyc(
  locale: string,
  rawInput: unknown,
): Promise<SubmitPayoutKycResult> {
  const parsed = blueprintPayoutKycInput.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid payout details.' };
  }
  const data = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, error: 'You must be signed in to set up a payout account.' };
  }

  const { error } = await supabase.rpc('blueprint_payout_submit_kyc', {
    p_owner_kind: data.owner_kind,
    p_owner_id: data.owner_id,
    p_account_holder_name: data.account_holder_name,
    p_pan_last4: data.pan_last4,
    p_bank_account_last4: data.bank_account_last4,
    p_bank_ifsc: data.bank_ifsc,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/${locale}/solution-blueprints/payouts`, 'page');
  return { ok: true };
}
