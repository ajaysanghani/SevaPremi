import { z } from 'zod';

// Pricing modes (ADR 014 Decision D)
export const BLUEPRINT_LISTING_PRICING_MODES = ['free', 'fixed', 'pwyw'] as const;
export type BlueprintListingPricingMode = (typeof BLUEPRINT_LISTING_PRICING_MODES)[number];

export const BLUEPRINT_LISTING_STATUSES = ['draft', 'active', 'archived'] as const;
export type BlueprintListingStatus = (typeof BLUEPRINT_LISTING_STATUSES)[number];

export const BLUEPRINT_ENTITLEMENT_SOURCES = ['purchase', 'admin_grant'] as const;
export type BlueprintEntitlementSource = (typeof BLUEPRINT_ENTITLEMENT_SOURCES)[number];

// Split algorithm constants (ADR 014 Decision D — deterministic, coupled split)
// platform_pct: SevaPremi's share — platform config, bounded 20..40, default 30.
// ngo_pct: designer-set, floor 10.
// designer_pct: remainder = 100 - platform_pct - ngo_pct, hard floor 40.
export const PLATFORM_PCT_DEFAULT = 30;
export const PLATFORM_PCT_MIN = 20;
export const PLATFORM_PCT_MAX = 40;
export const NGO_PCT_MIN = 10;
export const NGO_PCT_DEFAULT = 10;
export const DESIGNER_PCT_MIN = 40;

// With platform_pct=30 (default): ngo_pct ceiling is 100 - 30 - 40 = 30
export const NGO_PCT_MAX_AT_DEFAULT_PLATFORM = 100 - PLATFORM_PCT_DEFAULT - DESIGNER_PCT_MIN;

export function computeDesignerPct(ngoPct: number, platformPct: number): number {
  return 100 - ngoPct - platformPct;
}

// Returns an error message if the split is invalid, null if valid.
export function validateSplitPcts(
  ngoPct: number,
  platformPct: number = PLATFORM_PCT_DEFAULT,
): string | null {
  if (ngoPct < NGO_PCT_MIN) return `NGO share must be at least ${NGO_PCT_MIN}%`;
  if (platformPct < PLATFORM_PCT_MIN || platformPct > PLATFORM_PCT_MAX) {
    return `Platform share must be between ${PLATFORM_PCT_MIN}% and ${PLATFORM_PCT_MAX}%`;
  }
  const designer = computeDesignerPct(ngoPct, platformPct);
  if (designer < DESIGNER_PCT_MIN) {
    return `Designer share (${designer}%) must be at least ${DESIGNER_PCT_MIN}%. Reduce NGO%.`;
  }
  return null;
}

// Input schema for author to create/update a listing.
// platform_pct is NOT a client input — it is hardcoded to PLATFORM_PCT_DEFAULT on the
// server. The validator only accepts ngo_pct (designer-set).
export const blueprintListingUpsert = z
  .object({
    pricing_mode: z.enum(BLUEPRINT_LISTING_PRICING_MODES),
    // price_paise in smallest unit (paise). The UI collects INR and converts.
    price_paise: z.number().int().positive().optional(),
    min_pwyw_paise: z.number().int().positive().optional(),
    ngo_pct: z
      .number()
      .int()
      .min(NGO_PCT_MIN, `NGO share must be at least ${NGO_PCT_MIN}%`)
      .max(
        NGO_PCT_MAX_AT_DEFAULT_PLATFORM,
        `NGO share cannot exceed ${NGO_PCT_MAX_AT_DEFAULT_PLATFORM}% (designer floor is ${DESIGNER_PCT_MIN}%)`,
      )
      .default(NGO_PCT_DEFAULT),
    promo_opt_in: z.boolean().default(false),
    status: z.enum(BLUEPRINT_LISTING_STATUSES).default('draft'),
  })
  .refine((d) => d.pricing_mode !== 'fixed' || (d.price_paise !== undefined && d.price_paise > 0), {
    message: 'Fixed pricing requires a price greater than 0',
    path: ['price_paise'],
  })
  .refine(
    (d) => d.pricing_mode !== 'pwyw' || (d.min_pwyw_paise !== undefined && d.min_pwyw_paise > 0),
    {
      message: 'Pay-what-you-wish requires a minimum price greater than 0',
      path: ['min_pwyw_paise'],
    },
  );

export type BlueprintListingUpsert = z.infer<typeof blueprintListingUpsert>;

// Shape returned from the DB for the public detail page.
export type BlueprintListingPublic = {
  blueprint_content_id: string;
  pricing_mode: BlueprintListingPricingMode;
  price_paise: number | null;
  min_pwyw_paise: number | null;
  ngo_pct: number;
  platform_pct: number;
  designer_pct: number;
  promo_opt_in: boolean;
  status: BlueprintListingStatus;
};

// Formats a paise amount as an INR string (e.g., 50000 → "₹500").
export function formatPaise(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}
