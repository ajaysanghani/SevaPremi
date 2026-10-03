/**
 * v2 · Cluster 18 · Sahayog Bazaar commerce — catalogue foundation (P3.9.3a).
 *
 * Source of truth is the hand-written migration
 * supabase/migrations/20260614000001_v2_c18_sevashop_catalogue.sql (RLS, CHECKs,
 * SECURITY DEFINER transitions, guard triggers live there). These Drizzle tables
 * mirror it for app-side type inference. Generated columns (search_tsv) are omitted.
 */
import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  smallint,
  numeric,
  jsonb,
  date,
  timestamp,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

export const productKinds = pgTable('product_kinds', {
  slug: text('slug').primaryKey(),
  label: text('label').notNull(),
  parentSlug: text('parent_slug'),
  sortOrder: smallint('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: tstz('created_at').notNull().defaultNow(),
});

export const merchants = pgTable(
  'merchants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull(),
    ownerProfileId: uuid('owner_profile_id').notNull(),
    stakeholderId: uuid('stakeholder_id'),
    displayName: text('display_name').notNull(),
    descriptionMd: text('description_md'),
    ecoCredentials: text('eco_credentials'),
    gstin: text('gstin'),
    localityId: uuid('locality_id'),
    logoBucket: text('logo_bucket'),
    logoKey: text('logo_key'),
    logoVisibility: text('logo_visibility'),
    status: text('status').notNull().default('submitted'),
    verified: boolean('verified').notNull().default(false),
    verifiedBy: uuid('verified_by'),
    verifiedAt: tstz('verified_at'),
    rejectedReason: text('rejected_reason'),
    createdBy: uuid('created_by').notNull(),
    deletedAt: tstz('deleted_at'),
    createdAt: tstz('created_at').notNull().defaultNow(),
    updatedAt: tstz('updated_at').notNull().defaultNow(),
  },
  (t) => ({
    slugIdx: uniqueIndex('merchants_slug_key').on(t.slug),
    statusIdx: index('merchants_status_idx').on(t.status, t.localityId),
    ownerIdx: index('merchants_owner_idx').on(t.ownerProfileId),
  }),
);

export const merchantAgreements = pgTable(
  'merchant_agreements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    merchantId: uuid('merchant_id').notNull(),
    termsKind: text('terms_kind').notNull(),
    commissionPct: numeric('commission_pct', { precision: 5, scale: 2 }).notNull().default('0'),
    payoutCadence: text('payout_cadence').notNull().default('weekly'),
    settlementHoldDays: smallint('settlement_hold_days').notNull().default(0),
    effectiveFrom: date('effective_from').notNull().defaultNow(),
    effectiveTo: date('effective_to'),
    status: text('status').notNull().default('draft'),
    signedDocBucket: text('signed_doc_bucket'),
    signedDocKey: text('signed_doc_key'),
    notes: text('notes'),
    createdBy: uuid('created_by').notNull(),
    createdAt: tstz('created_at').notNull().defaultNow(),
    updatedAt: tstz('updated_at').notNull().defaultNow(),
  },
  (t) => ({
    merchantIdx: index('merchant_agreements_merchant_idx').on(t.merchantId, t.status),
  }),
);

export const sevashopProducts = pgTable(
  'sevashop_products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull(),
    merchantId: uuid('merchant_id').notNull(),
    title: text('title').notNull(),
    descriptionMd: text('description_md'),
    productKindSlug: text('product_kind_slug'),
    primaryCategoryId: integer('primary_category_id'),
    pricePaise: integer('price_paise').notNull(),
    mrpPaise: integer('mrp_paise'),
    unit: text('unit').notNull().default('each'),
    hsnCode: text('hsn_code'),
    taxRateBps: integer('tax_rate_bps').notNull().default(0),
    ecoAttrs: jsonb('eco_attrs').notNull().default({}),
    originKind: text('origin_kind'),
    fulfillmentKind: text('fulfillment_kind'),
    authenticCircular: boolean('authentic_circular').notNull().default(false),
    badgeGrantedBy: uuid('badge_granted_by'),
    badgeGrantedAt: tstz('badge_granted_at'),
    status: text('status').notNull().default('draft'),
    rejectedReason: text('rejected_reason'),
    coverBucket: text('cover_bucket'),
    coverKey: text('cover_key'),
    coverVisibility: text('cover_visibility'),
    createdBy: uuid('created_by').notNull(),
    deletedAt: tstz('deleted_at'),
    createdAt: tstz('created_at').notNull().defaultNow(),
    updatedAt: tstz('updated_at').notNull().defaultNow(),
  },
  (t) => ({
    slugIdx: uniqueIndex('sevashop_products_slug_key').on(t.slug),
    statusIdx: index('sevashop_products_status_idx').on(t.status, t.productKindSlug),
    merchantIdx: index('sevashop_products_merchant_idx').on(t.merchantId, t.status),
  }),
);

export const razorpayLinkedAccounts = pgTable(
  'razorpay_linked_accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // owner_kind: merchant | kendra_operator | delivery_partner | designer | ngo
    ownerKind: text('owner_kind').notNull(),
    ownerId: uuid('owner_id').notNull(),
    razorpayAccountId: text('razorpay_account_id'),
    kycStatus: text('kyc_status').notNull().default('pending'),
    status: text('status').notNull().default('active'),
    // P3.12 Slice 5 KYC capture. Full PAN/bank are never stored (Razorpay Route
    // is the KYC system-of-record); only last4 (PII → redacted in _safe view).
    accountHolderName: text('account_holder_name'),
    panLast4: text('pan_last4'),
    bankAccountLast4: text('bank_account_last4'),
    bankIfsc: text('bank_ifsc'),
    kycSubmittedAt: tstz('kyc_submitted_at'),
    kycReviewedAt: tstz('kyc_reviewed_at'),
    kycReviewedBy: uuid('kyc_reviewed_by'),
    kycRejectionReason: text('kyc_rejection_reason'),
    createdAt: tstz('created_at').notNull().defaultNow(),
    updatedAt: tstz('updated_at').notNull().defaultNow(),
  },
  (t) => ({
    ownerIdx: index('razorpay_linked_accounts_owner_idx').on(t.ownerKind, t.ownerId),
  }),
);

export type Merchant = typeof merchants.$inferSelect;
export type NewMerchant = typeof merchants.$inferInsert;
export type MerchantAgreement = typeof merchantAgreements.$inferSelect;
export type SevashopProduct = typeof sevashopProducts.$inferSelect;
export type NewSevashopProduct = typeof sevashopProducts.$inferInsert;
export type ProductKind = typeof productKinds.$inferSelect;
export type RazorpayLinkedAccount = typeof razorpayLinkedAccounts.$inferSelect;

// ── P3.9.4 · Kendra fulfilment (inventory + consignment) ──

export const kendras = pgTable(
  'kendras',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    localityId: uuid('locality_id'),
    layer: text('layer'),
    stewardProfileId: uuid('steward_profile_id'),
    hostOrgName: text('host_org_name'),
    isVirtual: boolean('is_virtual').notNull().default(false),
    isPhysical: boolean('is_physical').notNull().default(true),
    status: text('status').notNull().default('pending'),
    activatedAt: tstz('activated_at'),
    createdBy: uuid('created_by').notNull(),
    deletedAt: tstz('deleted_at'),
    createdAt: tstz('created_at').notNull().defaultNow(),
    updatedAt: tstz('updated_at').notNull().defaultNow(),
  },
  (t) => ({
    slugIdx: uniqueIndex('kendras_slug_key').on(t.slug),
    statusIdx: index('kendras_status_idx').on(t.status, t.localityId),
  }),
);

export const kendraServiceability = pgTable('kendra_serviceability', {
  id: uuid('id').primaryKey().defaultRandom(),
  kendraId: uuid('kendra_id').notNull(),
  pincode: text('pincode'),
  localityId: uuid('locality_id'),
  deliveryFeePaise: integer('delivery_fee_paise').notNull().default(0),
  freeAbovePaise: integer('free_above_paise'),
  etaMinutes: integer('eta_minutes'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: tstz('created_at').notNull().defaultNow(),
  updatedAt: tstz('updated_at').notNull().defaultNow(),
});

export const kendraInventory = pgTable(
  'kendra_inventory',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    kendraId: uuid('kendra_id').notNull(),
    productId: uuid('product_id').notNull(),
    merchantId: uuid('merchant_id').notNull(),
    agreementId: uuid('agreement_id'),
    qtyOnHand: integer('qty_on_hand').notNull().default(0),
    qtyReserved: integer('qty_reserved').notNull().default(0),
    ownership: text('ownership').notNull().default('merchant'),
    reorderLevel: integer('reorder_level').notNull().default(0),
    updatedAt: tstz('updated_at').notNull().defaultNow(),
  },
  (t) => ({
    uniq: uniqueIndex('kendra_inventory_kendra_id_product_id_merchant_id_key').on(
      t.kendraId,
      t.productId,
      t.merchantId,
    ),
  }),
);

export const kendraStockLedger = pgTable('kendra_stock_ledger', {
  id: uuid('id').primaryKey().defaultRandom(),
  kendraId: uuid('kendra_id').notNull(),
  productId: uuid('product_id').notNull(),
  merchantId: uuid('merchant_id').notNull(),
  delta: integer('delta').notNull(),
  reason: text('reason').notNull(),
  refType: text('ref_type'),
  refId: uuid('ref_id'),
  balanceAfter: integer('balance_after').notNull(),
  createdBy: uuid('created_by'),
  createdAt: tstz('created_at').notNull().defaultNow(),
});

export const merchantConsignments = pgTable(
  'merchant_consignments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    merchantId: uuid('merchant_id').notNull(),
    kendraId: uuid('kendra_id').notNull(),
    agreementId: uuid('agreement_id'),
    status: text('status').notNull().default('planned'),
    plannedAt: tstz('planned_at'),
    receivedAt: tstz('received_at'),
    receivedBy: uuid('received_by'),
    docBucket: text('doc_bucket'),
    docKey: text('doc_key'),
    notes: text('notes'),
    createdBy: uuid('created_by').notNull(),
    createdAt: tstz('created_at').notNull().defaultNow(),
    updatedAt: tstz('updated_at').notNull().defaultNow(),
  },
  (t) => ({
    merchantIdx: index('merchant_consignments_merchant_idx').on(t.merchantId, t.status),
    kendraIdx: index('merchant_consignments_kendra_idx').on(t.kendraId, t.status),
  }),
);

export const consignmentLines = pgTable('consignment_lines', {
  id: uuid('id').primaryKey().defaultRandom(),
  consignmentId: uuid('consignment_id').notNull(),
  productId: uuid('product_id').notNull(),
  qtyPlanned: integer('qty_planned').notNull(),
  qtyReceived: integer('qty_received').notNull().default(0),
  unitCostPaise: integer('unit_cost_paise'),
  batch: text('batch'),
  expiry: date('expiry'),
  createdAt: tstz('created_at').notNull().defaultNow(),
});

export type Kendra = typeof kendras.$inferSelect;
export type KendraServiceability = typeof kendraServiceability.$inferSelect;
export type KendraInventory = typeof kendraInventory.$inferSelect;
export type KendraStockLedger = typeof kendraStockLedger.$inferSelect;
export type MerchantConsignment = typeof merchantConsignments.$inferSelect;
export type ConsignmentLine = typeof consignmentLines.$inferSelect;

// ── P3.9.5 · Orders + prepaid checkout ──
// Source of truth: supabase/migrations/20260615000001_v2_c18_sevashop_orders.sql.
// Orders/items/payments/splits are written ONLY by SECURITY DEFINER functions
// (sevashop_place_order / _order_transition / _record_payment) — no client writes.

export const sevashopOrders = pgTable(
  'sevashop_orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderNo: text('order_no').notNull(),
    buyerId: uuid('buyer_id').notNull(),
    kendraId: uuid('kendra_id').notNull(),
    localityId: uuid('locality_id'),
    fulfillmentMethod: text('fulfillment_method').notNull(),
    paymentMethod: text('payment_method').notNull(),
    status: text('status').notNull().default('created'),
    subtotalPaise: integer('subtotal_paise').notNull().default(0),
    deliveryFeePaise: integer('delivery_fee_paise').notNull().default(0),
    discountPaise: integer('discount_paise').notNull().default(0),
    pointsRedeemed: integer('points_redeemed').notNull().default(0),
    taxPaise: integer('tax_paise').notNull().default(0),
    totalPaise: integer('total_paise').notNull().default(0),
    contactName: text('contact_name'),
    contactPhone: text('contact_phone'),
    shippingAddress: text('shipping_address'),
    pickupAt: tstz('pickup_at'),
    cancelReason: text('cancel_reason'),
    placedAt: tstz('placed_at').notNull().defaultNow(),
    confirmedAt: tstz('confirmed_at'),
    packedAt: tstz('packed_at'),
    createdBy: uuid('created_by').notNull(),
    createdAt: tstz('created_at').notNull().defaultNow(),
    updatedAt: tstz('updated_at').notNull().defaultNow(),
  },
  (t) => ({
    orderNoIdx: uniqueIndex('sevashop_orders_order_no_key').on(t.orderNo),
    buyerIdx: index('sevashop_orders_buyer_idx').on(t.buyerId, t.status),
    kendraIdx: index('sevashop_orders_kendra_idx').on(t.kendraId, t.status),
  }),
);

export const sevashopOrderItems = pgTable(
  'sevashop_order_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id').notNull(),
    productId: uuid('product_id').notNull(),
    merchantId: uuid('merchant_id').notNull(),
    agreementId: uuid('agreement_id'),
    qty: integer('qty').notNull(),
    unitPricePaise: integer('unit_price_paise').notNull(),
    taxPaise: integer('tax_paise').notNull().default(0),
    lineTotalPaise: integer('line_total_paise').notNull(),
    commissionPctSnapshot: numeric('commission_pct_snapshot', { precision: 5, scale: 2 })
      .notNull()
      .default('0'),
    merchantPayablePaise: integer('merchant_payable_paise').notNull().default(0),
    titleSnapshot: text('title_snapshot').notNull(),
    createdAt: tstz('created_at').notNull().defaultNow(),
  },
  (t) => ({
    orderIdx: index('sevashop_order_items_order_idx').on(t.orderId),
    merchantIdx: index('sevashop_order_items_merchant_idx').on(t.merchantId),
  }),
);

export const sevashopPayments = pgTable(
  'sevashop_payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id').notNull(),
    razorpayOrderId: text('razorpay_order_id').notNull(),
    razorpayPaymentId: text('razorpay_payment_id'),
    amountPaise: integer('amount_paise').notNull(),
    status: text('status').notNull().default('created'),
    method: text('method'),
    raw: jsonb('raw').notNull().default({}),
    createdAt: tstz('created_at').notNull().defaultNow(),
    updatedAt: tstz('updated_at').notNull().defaultNow(),
  },
  (t) => ({
    rzpOrderIdx: uniqueIndex('sevashop_payments_razorpay_order_id_key').on(t.razorpayOrderId),
    orderIdx: index('sevashop_payments_order_idx').on(t.orderId),
  }),
);

export const sevashopPaymentSplits = pgTable(
  'sevashop_payment_splits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    paymentId: uuid('payment_id').notNull(),
    payeeKind: text('payee_kind').notNull(),
    payeeAccountRef: text('payee_account_ref'),
    amountPaise: integer('amount_paise').notNull(),
    transferRef: text('transfer_ref'),
    status: text('status').notNull().default('pending'),
    createdAt: tstz('created_at').notNull().defaultNow(),
  },
  (t) => ({
    paymentIdx: index('sevashop_payment_splits_payment_idx').on(t.paymentId),
  }),
);

export type SevashopOrder = typeof sevashopOrders.$inferSelect;
export type SevashopOrderItem = typeof sevashopOrderItems.$inferSelect;
export type SevashopPayment = typeof sevashopPayments.$inferSelect;
export type SevashopPaymentSplit = typeof sevashopPaymentSplits.$inferSelect;
