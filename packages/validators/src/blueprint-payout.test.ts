import { describe, it, expect } from 'vitest';
import {
  blueprintPayoutKycInput,
  blueprintPayoutReviewInput,
  isPayoutAccountPayable,
} from './blueprint-payout';

const validKyc = {
  owner_kind: 'designer',
  owner_id: '12345678-1234-1234-1234-123456789abc',
  account_holder_name: 'Asha Devi',
  pan_last4: '234f',
  bank_account_last4: '6789',
  bank_ifsc: 'hdfc0001234',
};

describe('blueprintPayoutKycInput', () => {
  it('accepts valid KYC details and upper-cases PAN + IFSC', () => {
    const result = blueprintPayoutKycInput.safeParse(validKyc);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.pan_last4).toBe('234F');
      expect(result.data.bank_ifsc).toBe('HDFC0001234');
    }
  });

  it('rejects an invalid owner_kind (e.g. merchant)', () => {
    const result = blueprintPayoutKycInput.safeParse({ ...validKyc, owner_kind: 'merchant' });
    expect(result.success).toBe(false);
  });

  it('rejects a bank last4 that is not 4 digits', () => {
    const result = blueprintPayoutKycInput.safeParse({ ...validKyc, bank_account_last4: '12a4' });
    expect(result.success).toBe(false);
  });

  it('rejects a malformed IFSC', () => {
    const result = blueprintPayoutKycInput.safeParse({ ...validKyc, bank_ifsc: 'HDFC1234567' });
    expect(result.success).toBe(false);
  });
});

describe('blueprintPayoutReviewInput', () => {
  it('requires a razorpay_account_id when activating', () => {
    const result = blueprintPayoutReviewInput.safeParse({
      account_id: '12345678-1234-1234-1234-123456789abc',
      decision: 'activated',
    });
    expect(result.success).toBe(false);
  });

  it('accepts an activation with a razorpay_account_id', () => {
    const result = blueprintPayoutReviewInput.safeParse({
      account_id: '12345678-1234-1234-1234-123456789abc',
      decision: 'activated',
      razorpay_account_id: 'acc_ABC123',
    });
    expect(result.success).toBe(true);
  });

  it('requires a reason when rejecting', () => {
    const result = blueprintPayoutReviewInput.safeParse({
      account_id: '12345678-1234-1234-1234-123456789abc',
      decision: 'rejected',
    });
    expect(result.success).toBe(false);
  });
});

describe('isPayoutAccountPayable', () => {
  it('is true only when activated + active + has a razorpay id', () => {
    expect(
      isPayoutAccountPayable({
        kyc_status: 'activated',
        status: 'active',
        razorpay_account_id: 'acc_1',
      }),
    ).toBe(true);
  });

  it('is false when not yet activated', () => {
    expect(
      isPayoutAccountPayable({
        kyc_status: 'under_review',
        status: 'active',
        razorpay_account_id: 'acc_1',
      }),
    ).toBe(false);
  });

  it('is false when no razorpay id is linked', () => {
    expect(
      isPayoutAccountPayable({
        kyc_status: 'activated',
        status: 'active',
        razorpay_account_id: null,
      }),
    ).toBe(false);
  });

  it('is false for a null account', () => {
    expect(isPayoutAccountPayable(null)).toBe(false);
  });
});
