import { z } from 'zod';

// P3.12 Slice 7 — Blueprint promo codes (ADR 014 Decision D).
// Discount applies to the DESIGNER's rupee share ONLY; NGO + platform stay whole.
// Designer must have opted in (blueprint_listings.promo_opt_in = true).

export const PROMO_DISCOUNT_KINDS = ['flat', 'pct'] as const;
export type PromoDiscountKind = (typeof PROMO_DISCOUNT_KINDS)[number];
export const PromoDiscountKindSchema = z.enum(['flat', 'pct']);

// What blueprint_promo_codes SELECT returns to authenticated users.
export type BlueprintPromoCodePublic = {
  id: string;
  code: string;
  discount_kind: PromoDiscountKind;
  // flat → paise; pct → integer percent (1-100) of the designer rupee share
  discount_value: number;
  blueprint_content_id: string | null;
  designer_optin_required: boolean;
  valid_from: string;
  valid_to: string;
  max_uses: number | null;
  uses_count: number;
};

// Input for the promo-lookup server action (pre-checkout preview).
export const blueprintPromoLookupInput = z.object({
  code: z
    .string()
    .min(3, 'Promo code must be at least 3 characters')
    .max(30, 'Promo code must be at most 30 characters')
    .transform((v) => v.trim().toUpperCase()),
  blueprint_content_id: z.string().uuid(),
  // designer's base rupee share from computeBlueprintSplit — needed to compute
  // the effective discount for the preview before checkout is called.
  designer_paise: z.number().int().nonnegative(),
});

export type BlueprintPromoLookupInput = z.infer<typeof blueprintPromoLookupInput>;

// Mirrors the SQL discount algorithm in blueprint_place_order exactly:
//   flat: raw = discount_value (paise)
//   pct:  raw = round(designerPaise * discount_value / 100)
//   cap:  discount = min(raw, designerPaise)   -- designer share ≥ 0
export function computePromoDiscount(
  discountKind: PromoDiscountKind,
  discountValue: number,
  designerPaise: number,
): number {
  let raw: number;
  if (discountKind === 'flat') {
    raw = discountValue;
  } else {
    // pct: integer percentage of the designer's base rupee share.
    raw = Math.round((designerPaise * discountValue) / 100);
  }
  return Math.min(raw, designerPaise);
}
