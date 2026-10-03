import { z } from 'zod';

// P3.12 Slice 5 — blueprint payout / KYC onboarding (ADR 014 Decisions A + C).
// Full PAN / bank account are NEVER collected here: Razorpay Route is the KYC
// system-of-record. We capture only last4 + IFSC + holder name, which the
// SECURITY DEFINER blueprint_payout_submit_kyc() RPC writes.

export const BLUEPRINT_PAYOUT_OWNER_KINDS = ['designer', 'ngo'] as const;
export type BlueprintPayoutOwnerKind = (typeof BLUEPRINT_PAYOUT_OWNER_KINDS)[number];

// KYC status mirrors razorpay_linked_accounts.kyc_status.
export const BLUEPRINT_PAYOUT_KYC_STATUSES = [
  'pending',
  'under_review',
  'activated',
  'rejected',
] as const;
export type BlueprintPayoutKycStatus = (typeof BLUEPRINT_PAYOUT_KYC_STATUSES)[number];

// PAN last4 = 3 digits + a check letter (e.g. "234F") → uppercase alphanumeric.
const PAN_LAST4_REGEX = /^[0-9A-Z]{4}$/;
const BANK_LAST4_REGEX = /^[0-9]{4}$/;
// IFSC: 4 letters + 0 + 6 alphanumerics (RBI format).
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export const blueprintPayoutKycInput = z.object({
  owner_kind: z.enum(BLUEPRINT_PAYOUT_OWNER_KINDS),
  // For a designer this is their own profile id; for an NGO, the stakeholder id.
  owner_id: z.string().uuid('Must be a valid UUID'),
  account_holder_name: z.string().trim().min(2, 'Name is too short').max(120, 'Name is too long'),
  pan_last4: z
    .string()
    .trim()
    .transform((s) => s.toUpperCase())
    .pipe(z.string().regex(PAN_LAST4_REGEX, 'Enter the last 4 characters of the PAN')),
  bank_account_last4: z
    .string()
    .trim()
    .regex(BANK_LAST4_REGEX, 'Enter the last 4 digits of the bank account'),
  bank_ifsc: z
    .string()
    .trim()
    .transform((s) => s.toUpperCase())
    .pipe(z.string().regex(IFSC_REGEX, 'Enter a valid IFSC code')),
});

export type BlueprintPayoutKycInput = z.infer<typeof blueprintPayoutKycInput>;

// Admin review decision. 'activated' must carry a Razorpay linked-account id;
// 'rejected' must carry a reason. Enforced again at the DB.
export const blueprintPayoutReviewInput = z
  .object({
    account_id: z.string().uuid('Must be a valid UUID'),
    decision: z.enum(['activated', 'rejected']),
    razorpay_account_id: z.string().trim().min(3).max(64).optional(),
    rejection_reason: z.string().trim().min(10, 'Reason is too short').max(500).optional(),
  })
  .refine((d) => d.decision !== 'activated' || !!d.razorpay_account_id, {
    message: 'Activation requires a Razorpay linked-account id',
    path: ['razorpay_account_id'],
  })
  .refine((d) => d.decision !== 'rejected' || !!d.rejection_reason, {
    message: 'Rejection requires a reason',
    path: ['rejection_reason'],
  });

export type BlueprintPayoutReviewInput = z.infer<typeof blueprintPayoutReviewInput>;

// Shape of a payout account as read through razorpay_linked_accounts_safe.
export type BlueprintPayoutAccountSafe = {
  id: string;
  owner_kind: string;
  owner_id: string;
  razorpay_account_id: string | null;
  account_holder_name: string | null;
  pan_last4: string | null; // already redacted by the view ("XXXX")
  bank_account_last4: string | null; // already redacted by the view ("XXXX")
  bank_ifsc: string | null;
  kyc_status: BlueprintPayoutKycStatus;
  status: string;
  kyc_submitted_at: string | null;
  kyc_reviewed_at: string | null;
  kyc_rejection_reason: string | null;
};

// True once a payee can receive money (mirrors blueprint_payee_payable()).
export function isPayoutAccountPayable(
  account: Pick<BlueprintPayoutAccountSafe, 'kyc_status' | 'status' | 'razorpay_account_id'> | null,
): boolean {
  return (
    !!account &&
    account.kyc_status === 'activated' &&
    account.status === 'active' &&
    !!account.razorpay_account_id
  );
}
