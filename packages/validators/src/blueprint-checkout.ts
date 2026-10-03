import { z } from 'zod';

// P3.12 Slice 6 — blueprint checkout (ADR 014 Decisions C + D).
// P3.12 Slice 7 — promo_code added (optional; validated server-side in the RPC).

// Buyer's checkout input. amount_paise is the FULL listing price before any promo
// discount (validated server-side against the listing); the DB RPC re-checks it
// and applies the discount. ngo_stakeholder_id must be one of the blueprint's
// designated NGO options (enforced in blueprint_place_order).
export const blueprintCheckoutInput = z.object({
  blueprint_content_id: z.string().uuid('Must be a valid blueprint id'),
  ngo_stakeholder_id: z.string().uuid('Pick an NGO to support'),
  amount_paise: z.number().int().positive('Enter a valid amount'),
  // Promo code is optional; when present the RPC validates it and applies the
  // discount to the designer's share. The RPC normalises to uppercase internally.
  promo_code: z
    .string()
    .min(1)
    .max(30)
    .transform((v) => v.trim().toUpperCase())
    .optional(),
});

export type BlueprintCheckoutInput = z.infer<typeof blueprintCheckoutInput>;

// Signature-verification input for the client success handler (backstop to the
// webhook; blueprint_record_payment is idempotent so double-capture is a no-op).
export const blueprintVerifyInput = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export type BlueprintVerifyInput = z.infer<typeof blueprintVerifyInput>;

export type BlueprintSplit = {
  ngoPaise: number;
  platformPaise: number;
  designerPaise: number;
};

// Deterministic coupled split — MUST match blueprint_place_order() in SQL:
//   ngo      = round(amount * ngo_pct/100)
//   platform = round(amount * platform_pct/100)
//   designer = amount - ngo - platform   (absorbs the rounding remainder)
// For positive amounts JS Math.round and Postgres round() agree (half-up).
export function computeBlueprintSplit(
  amountPaise: number,
  ngoPct: number,
  platformPct: number,
): BlueprintSplit {
  const ngoPaise = Math.round((amountPaise * ngoPct) / 100);
  const platformPaise = Math.round((amountPaise * platformPct) / 100);
  const designerPaise = amountPaise - ngoPaise - platformPaise;
  return { ngoPaise, platformPaise, designerPaise };
}
