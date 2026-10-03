import { z } from 'zod';

// ── Enums (mirror the DB CHECK constraints in
//    supabase/migrations/20260614000001_v2_c18_sevashop_catalogue.sql) ──

export const MERCHANT_STATUSES = [
  'submitted',
  'under_review',
  'approved',
  'suspended',
  'rejected',
] as const;
export type MerchantStatus = (typeof MERCHANT_STATUSES)[number];

export const MERCHANT_TERMS_KINDS = ['consignment', 'wholesale'] as const;
export type MerchantTermsKind = (typeof MERCHANT_TERMS_KINDS)[number];

export const PRODUCT_STATUSES = [
  'draft',
  'pending_review',
  'active',
  'rejected',
  'archived',
] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

// GSTIN: 2-digit state + 10-char PAN block + entity + 'Z' + checksum.
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(''));

// ── Merchant application (EcoMerchant self-apply) ──
export const merchantApplySchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Please enter your shop or producer name.')
    .max(120, 'Name is too long.'),
  descriptionMd: optionalText(2000),
  ecoCredentials: optionalText(1000),
  gstin: z
    .string()
    .trim()
    .regex(GSTIN_REGEX, 'Please enter a valid 15-character GSTIN.')
    .optional()
    .or(z.literal('')),
  localityId: z.string().uuid('Pick a valid locality.').optional().or(z.literal('')),
});
export type MerchantApplyInput = z.infer<typeof merchantApplySchema>;

// ── Product create / edit (merchant portal) ──
export const productCreateSchema = z.object({
  title: z.string().trim().min(2, 'Please enter a product title.').max(140, 'Title is too long.'),
  descriptionMd: optionalText(4000),
  productKindSlug: z
    .string()
    .trim()
    .min(1, 'Pick a product category.')
    .max(60, 'Category slug is too long.'),
  pricePaise: z
    .number({ invalid_type_error: 'Enter a price.' })
    .int('Price must be a whole number of paise.')
    .min(0, 'Price cannot be negative.')
    .max(100_00_00_000, 'Price is too high.'),
  mrpPaise: z
    .number()
    .int()
    .min(0, 'MRP cannot be negative.')
    .max(100_00_00_000, 'MRP is too high.')
    .optional(),
  unit: z.string().trim().min(1).max(20).default('each'),
  hsnCode: optionalText(12),
  taxRateBps: z
    .number()
    .int('Tax rate must be whole basis points.')
    .min(0)
    .max(10_000, 'Tax rate cannot exceed 100%.')
    .default(0),
});
export type ProductCreateInput = z.infer<typeof productCreateSchema>;

// ── Admin transition payloads (calls SECURITY DEFINER RPCs) ──
export const merchantReviewSchema = z.object({
  merchantId: z.string().uuid(),
  status: z.enum(['under_review', 'approved', 'suspended', 'rejected']),
  reason: optionalText(500),
});
export type MerchantReviewInput = z.infer<typeof merchantReviewSchema>;

export const productModerateSchema = z.object({
  productId: z.string().uuid(),
  status: z.enum(['active', 'rejected', 'archived']),
  reason: optionalText(500),
});
export type ProductModerateInput = z.infer<typeof productModerateSchema>;

export const productSetBadgeSchema = z.object({
  productId: z.string().uuid(),
  granted: z.boolean(),
});
export type ProductSetBadgeInput = z.infer<typeof productSetBadgeSchema>;

// ── P3.9.4 · Kendra consignment / goods receipt ──

export const consignmentCreateSchema = z.object({
  kendraId: z.string().uuid('Pick a Kendra.'),
  notes: z.string().trim().max(1000).optional().or(z.literal('')),
  lines: z
    .array(
      z.object({
        productId: z.string().uuid(),
        qtyPlanned: z.number().int().min(1, 'Quantity must be at least 1.').max(1_000_000),
        unitCostPaise: z.number().int().min(0).optional(),
      }),
    )
    .min(1, 'Add at least one product.')
    .max(100, 'Up to 100 lines per deposit.'),
});
export type ConsignmentCreateInput = z.infer<typeof consignmentCreateSchema>;

export const goodsReceiptSchema = z.object({
  consignmentId: z.string().uuid(),
  lines: z
    .array(
      z.object({
        lineId: z.string().uuid(),
        qtyReceived: z.number().int().min(0).max(1_000_000),
      }),
    )
    .min(1),
});
export type GoodsReceiptInput = z.infer<typeof goodsReceiptSchema>;

// ── P3.9.5 · Cart + prepaid checkout ──

export const FULFILLMENT_METHODS = ['delivery', 'pickup'] as const;
export type FulfillmentMethod = (typeof FULFILLMENT_METHODS)[number];

// Indian mobile: 10 digits, optionally with +91 / 0 prefix and spacing.
const PHONE_REGEX = /^(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}$/;

export const cartItemSchema = z.object({
  productId: z.string().uuid(),
  qty: z.number().int().min(1, 'Quantity must be at least 1.').max(100, 'Up to 100 per item.'),
});
export type CartItemInput = z.infer<typeof cartItemSchema>;

export const checkoutSchema = z
  .object({
    // Kendra fields are dormant under drop-ship (ADR 012) — optional, set only
    // when a Kendra fulfils the order.
    kendraId: z.string().uuid().optional(),
    serviceabilityId: z.string().uuid().optional(),
    fulfillmentMethod: z.enum(FULFILLMENT_METHODS),
    contactName: z.string().trim().min(2, 'Please enter a contact name.').max(120),
    contactPhone: z.string().trim().regex(PHONE_REGEX, 'Enter a valid 10-digit mobile number.'),
    shippingAddress: z.string().trim().max(500).optional().or(z.literal('')),
    items: z.array(cartItemSchema).min(1, 'Your cart is empty.').max(50, 'Too many items.'),
  })
  .refine(
    (v) =>
      v.fulfillmentMethod === 'pickup' ||
      (!!v.shippingAddress && v.shippingAddress.trim().length >= 10),
    { message: 'Please enter a delivery address.', path: ['shippingAddress'] },
  );
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const ORDER_STATUSES = [
  'created',
  'payment_pending',
  'confirmed',
  'packed',
  'dispatched',
  'ready_for_pickup',
  'out_for_delivery',
  'delivered',
  'picked_up',
  'closed',
  'cancelled',
  'payment_failed',
  'returned',
  'rto',
  'refunded',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// Buyer cancel + operator pack are the only transitions wired in P3.9.5.
export const orderTransitionSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(['cancelled', 'packed']),
  reason: optionalText(500),
});
export type OrderTransitionInput = z.infer<typeof orderTransitionSchema>;

// Shape of the Razorpay webhook payment entity we rely on (HR2: validate at the
// trust boundary — the HMAC authenticates the sender, this validates the payload).
export const razorpayPaymentEntitySchema = z.object({
  id: z.string().min(1),
  order_id: z.string().min(1).optional(),
  method: z.string().optional(),
  notes: z.record(z.string()).optional(),
});
export type RazorpayPaymentEntity = z.infer<typeof razorpayPaymentEntitySchema>;
