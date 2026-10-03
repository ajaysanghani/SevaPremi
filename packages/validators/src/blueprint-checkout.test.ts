import { describe, it, expect } from 'vitest';
import {
  blueprintCheckoutInput,
  computeBlueprintSplit,
  type BlueprintSplit,
} from './blueprint-checkout';

describe('blueprintCheckoutInput', () => {
  const valid = {
    blueprint_content_id: '12345678-1234-1234-1234-123456789abc',
    ngo_stakeholder_id: '22345678-1234-1234-1234-123456789abc',
    amount_paise: 50000,
  };

  it('accepts a valid checkout input', () => {
    expect(blueprintCheckoutInput.safeParse(valid).success).toBe(true);
  });

  it('rejects a zero/negative amount', () => {
    expect(blueprintCheckoutInput.safeParse({ ...valid, amount_paise: 0 }).success).toBe(false);
    expect(blueprintCheckoutInput.safeParse({ ...valid, amount_paise: -100 }).success).toBe(false);
  });

  it('rejects a non-integer amount (paise are whole)', () => {
    expect(blueprintCheckoutInput.safeParse({ ...valid, amount_paise: 500.5 }).success).toBe(false);
  });

  it('rejects a missing NGO', () => {
    const { ngo_stakeholder_id: _omit, ...rest } = valid;
    void _omit;
    expect(blueprintCheckoutInput.safeParse(rest).success).toBe(false);
  });
});

describe('computeBlueprintSplit', () => {
  it('splits a clean ₹500 at 10/30/60 with no remainder', () => {
    const s = computeBlueprintSplit(50000, 10, 30);
    expect(s).toEqual<BlueprintSplit>({
      ngoPaise: 5000,
      platformPaise: 15000,
      designerPaise: 30000,
    });
  });

  it('always sums back to the amount (designer absorbs rounding)', () => {
    for (const amount of [12345, 99, 100001, 7, 333333]) {
      const s = computeBlueprintSplit(amount, 10, 30);
      expect(s.ngoPaise + s.platformPaise + s.designerPaise).toBe(amount);
      expect(s.ngoPaise).toBeGreaterThanOrEqual(0);
      expect(s.platformPaise).toBeGreaterThanOrEqual(0);
      expect(s.designerPaise).toBeGreaterThanOrEqual(0);
    }
  });

  it('matches the rounding contract on an odd amount (₹123.45, 15/30)', () => {
    // ngo = round(12345 * 15/100) = round(1851.75) = 1852
    // platform = round(12345 * 30/100) = round(3703.5) = 3704
    // designer = 12345 - 1852 - 3704 = 6789
    expect(computeBlueprintSplit(12345, 15, 30)).toEqual<BlueprintSplit>({
      ngoPaise: 1852,
      platformPaise: 3704,
      designerPaise: 6789,
    });
  });
});
