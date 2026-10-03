/**
 * v2 Schema · Cluster 4 · Content core + sidecars
 * Tables: content (RENAME←posts), content_i18n, problem_details,
 *         idea_details, solution_blueprint_details, story_details, inspiration_details,
 *         content_duplicate_suggestions, content_features, retrospectives
 * (DAG tables solution_blueprint_steps/edges/step_types: on-ship)
 */
import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  smallint,
  numeric,
  jsonb,
  primaryKey,
  index,
  unique,
} from 'drizzle-orm/pg-core';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

// ---------------------------------------------------------------------------
// content — universal shareable atom (RENAME ← posts)
// ---------------------------------------------------------------------------
export const content = pgTable(
  'content',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    type: text('type').notNull(),
    slug: text('slug').notNull().unique(),
    authorId: uuid('author_id').notNull(),
    localityId: uuid('locality_id'),
    categoryId: uuid('category_id'),
    sourceLang: text('source_lang').notNull().default('en'),
    sourceModality: text('source_modality').notNull().default('text'),
    visibility: text('visibility').notNull().default('public'),
    moderationState: text('moderation_state').notNull().default('visible'),
    currentStage: text('current_stage'),
    stageEnteredAt: tstz('stage_entered_at'),
    canonicalContentId: uuid('canonical_content_id'),
    isEditorial: boolean('is_editorial').notNull().default(false),
    adoptedFromEditorial: boolean('adopted_from_editorial').notNull().default(false),
    adoptedAt: tstz('adopted_at'),
    adoptedBy: uuid('adopted_by'),
    staticOgBucket: text('static_og_bucket'),
    staticOgKey: text('static_og_key'),
    staticOgVisibility: text('static_og_visibility'),
    geoBlockedIn: text('geo_blocked_in').array().notNull().default([]),
    // tags_cache is trigger-maintained from entity_tags (source of truth)
    tagsCache: text('tags_cache').array().notNull().default([]),
    likeCount: integer('like_count').notNull().default(0),
    verifyCount: integer('verify_count').notNull().default(0),
    saveCount: integer('save_count').notNull().default(0),
    shareCount: integer('share_count').notNull().default(0),
    commentCount: integer('comment_count').notNull().default(0),
    flagCount: integer('flag_count').notNull().default(0),
    viewCount: integer('view_count').notNull().default(0),
    deletedAt: tstz('deleted_at'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxTypeState: index('content_type_state_idx').on(t.type, t.moderationState, t.visibility),
    idxLocality: index('content_locality_idx').on(t.localityId),
    idxCategory: index('content_category_idx').on(t.categoryId),
    idxStage: index('content_stage_idx').on(t.currentStage),
    idxAuthor: index('content_author_idx').on(t.authorId),
  }),
);

export type Content = typeof content.$inferSelect;
export type NewContent = typeof content.$inferInsert;

// ---------------------------------------------------------------------------
// content_i18n — per-locale title + body (RENAME ← post_i18n)
// ---------------------------------------------------------------------------
export const contentI18n = pgTable(
  'content_i18n',
  {
    contentId: uuid('content_id').notNull(),
    locale: text('locale').notNull(),
    title: text('title').notNull(),
    bodyMd: text('body_md'),
    summaryMd: text('summary_md'),
    source: text('source').notNull().default('human'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.contentId, t.locale] }),
  }),
);

export type ContentI18n = typeof contentI18n.$inferSelect;
export type NewContentI18n = typeof contentI18n.$inferInsert;

// ---------------------------------------------------------------------------
// problem_details
// ---------------------------------------------------------------------------
export const problemDetails = pgTable('problem_details', {
  contentId: uuid('content_id').primaryKey().notNull(),
  severity: smallint('severity'),
  status: text('status').notNull().default('reported'),
  pincode: text('pincode'),
  lat: numeric('lat', { precision: 9, scale: 6 }),
  lng: numeric('lng', { precision: 9, scale: 6 }),
  beneficiaryCount: integer('beneficiary_count'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type ProblemDetails = typeof problemDetails.$inferSelect;
export type NewProblemDetails = typeof problemDetails.$inferInsert;

// ---------------------------------------------------------------------------
// idea_details
// ---------------------------------------------------------------------------
export const ideaDetails = pgTable('idea_details', {
  contentId: uuid('content_id').primaryKey().notNull(),
  parentProblemId: uuid('parent_problem_id'),
  summaryMd: text('summary_md'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type IdeaDetails = typeof ideaDetails.$inferSelect;
export type NewIdeaDetails = typeof ideaDetails.$inferInsert;

// ---------------------------------------------------------------------------
// solution_blueprint_details
// ---------------------------------------------------------------------------
export const solutionBlueprintDetails = pgTable('solution_blueprint_details', {
  contentId: uuid('content_id').primaryKey().notNull(),
  methodologyMd: text('methodology_md'),
  materialsRequired: text('materials_required').array().notNull().default([]),
  estimatedDurationDays: integer('estimated_duration_days'),
  estimatedCostInrMin: numeric('estimated_cost_inr_min', { precision: 12, scale: 2 }),
  estimatedCostInrMax: numeric('estimated_cost_inr_max', { precision: 12, scale: 2 }),
  estimatedVolunteersMin: integer('estimated_volunteers_min'),
  workflowState: text('workflow_state').notNull().default('draft'),
  beneficiaryValidationStatus: text('beneficiary_validation_status').notNull().default('pending'),
  submittedForReviewAt: tstz('submitted_for_review_at'),
  verifiedBy: uuid('verified_by'),
  verifiedAt: tstz('verified_at'),
  verificationNotes: text('verification_notes'),
  rejectedAt: tstz('rejected_at'),
  rejectedReason: text('rejected_reason'),
  adoptedCount: integer('adopted_count').notNull().default(0),
  inspiredByContentId: uuid('inspired_by_content_id'),
  // P3.13 Slice 0 (ADR 015) — card-rendering + social-proof additive columns.
  tagline: text('tagline'),
  coverBucket: text('cover_bucket'),
  coverKey: text('cover_key'),
  coverVisibility: text('cover_visibility'),
  actionCircleCount: integer('action_circle_count').notNull().default(0),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type SolutionBlueprintDetails = typeof solutionBlueprintDetails.$inferSelect;
export type NewSolutionBlueprintDetails = typeof solutionBlueprintDetails.$inferInsert;

// ---------------------------------------------------------------------------
// blueprint_sections — open section tree scaffolded by BLUEPRINT_OUTLINE
// (P3.13 Slice 2 / ADR 015; generalized from the P3.12 7-value section_kind enum)
// ---------------------------------------------------------------------------
export const blueprintSections = pgTable(
  'blueprint_sections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    blueprintContentId: uuid('blueprint_content_id').notNull(),
    // P3.13 Slice 2 (ADR 015): generalized from a 7-value `section_kind` enum to an
    // open section tree scaffolded by BLUEPRINT_OUTLINE.
    sectionKey: text('section_key').notNull(),
    parentSectionId: uuid('parent_section_id'),
    blockKind: text('block_kind').notNull().default('prose'),
    data: jsonb('data').notNull().default({}),
    status: text('status').notNull().default('complete'),
    bodyMd: text('body_md').notNull().default(''),
    position: integer('position').notNull().default(0),
    isPremium: boolean('is_premium').notNull().default(false),
    createdBy: uuid('created_by'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    uniqKey: unique('blueprint_sections_blueprint_content_id_section_key_key').on(
      t.blueprintContentId,
      t.sectionKey,
    ),
    idxContent: index('blueprint_sections_content_idx').on(t.blueprintContentId, t.position),
    idxParent: index('blueprint_sections_parent_idx').on(t.parentSectionId),
  }),
);

export type BlueprintSection = typeof blueprintSections.$inferSelect;
export type NewBlueprintSection = typeof blueprintSections.$inferInsert;

// ---------------------------------------------------------------------------
// blueprint_listings — pricing/listing metadata (P3.12 Slice 3 / ADR 014)
// ---------------------------------------------------------------------------
export const blueprintListings = pgTable('blueprint_listings', {
  blueprintContentId: uuid('blueprint_content_id').primaryKey().notNull(),
  pricingMode: text('pricing_mode').notNull(),
  pricePaise: integer('price_paise'),
  minPwywPaise: integer('min_pwyw_paise'),
  ngoPct: integer('ngo_pct').notNull().default(10),
  platformPct: integer('platform_pct').notNull().default(30),
  designerPct: integer('designer_pct').notNull().default(60),
  promoOptIn: boolean('promo_opt_in').notNull().default(false),
  status: text('status').notNull().default('draft'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type BlueprintListing = typeof blueprintListings.$inferSelect;
export type NewBlueprintListing = typeof blueprintListings.$inferInsert;

// ---------------------------------------------------------------------------
// blueprint_entitlements — buyer unlock records (P3.12 Slice 3 / ADR 014)
// ---------------------------------------------------------------------------
export const blueprintEntitlements = pgTable(
  'blueprint_entitlements',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    buyerId: uuid('buyer_id').notNull(),
    blueprintContentId: uuid('blueprint_content_id').notNull(),
    source: text('source').notNull().default('purchase'),
    grantedAt: tstz('granted_at').defaultNow().notNull(),
  },
  (t) => ({
    uniq: unique('blueprint_entitlements_buyer_id_blueprint_content_id_key').on(
      t.buyerId,
      t.blueprintContentId,
    ),
    idxBuyer: index('blueprint_entitlements_buyer_idx').on(t.buyerId),
    idxContent: index('blueprint_entitlements_content_idx').on(t.blueprintContentId),
  }),
);

export type BlueprintEntitlement = typeof blueprintEntitlements.$inferSelect;
export type NewBlueprintEntitlement = typeof blueprintEntitlements.$inferInsert;

// ---------------------------------------------------------------------------
// blueprint_ngo_options — designer-designated eligible NGOs (P3.12 Slice 4)
// ---------------------------------------------------------------------------
export const blueprintNgoOptions = pgTable(
  'blueprint_ngo_options',
  {
    blueprintContentId: uuid('blueprint_content_id').notNull(),
    stakeholderId: uuid('stakeholder_id').notNull(),
    addedBy: uuid('added_by').notNull(),
    addedAt: tstz('added_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.blueprintContentId, t.stakeholderId] }),
    idxContent: index('blueprint_ngo_options_content_idx').on(t.blueprintContentId),
    idxStakeholder: index('blueprint_ngo_options_stakeholder_idx').on(t.stakeholderId),
  }),
);

export type BlueprintNgoOption = typeof blueprintNgoOptions.$inferSelect;
export type NewBlueprintNgoOption = typeof blueprintNgoOptions.$inferInsert;

// ---------------------------------------------------------------------------
// blueprint_innovators — credits a listed-innovator profile as the technology /
// venture behind a blueprint (P3.13 Slice 8). Author-curated, mirroring
// blueprint_ngo_options; public read keyed on blueprint visibility.
// ---------------------------------------------------------------------------
export const blueprintInnovators = pgTable(
  'blueprint_innovators',
  {
    blueprintContentId: uuid('blueprint_content_id').notNull(),
    innovatorProfileId: uuid('innovator_profile_id').notNull(),
    addedBy: uuid('added_by').notNull(),
    addedAt: tstz('added_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.blueprintContentId, t.innovatorProfileId] }),
    idxContent: index('blueprint_innovators_content_idx').on(t.blueprintContentId),
    idxProfile: index('blueprint_innovators_profile_idx').on(t.innovatorProfileId),
  }),
);

export type BlueprintInnovator = typeof blueprintInnovators.$inferSelect;
export type NewBlueprintInnovator = typeof blueprintInnovators.$inferInsert;

// ---------------------------------------------------------------------------
// blueprint_collections (+ items) — editorial-curated marketplace bundles
// (P3.13 Slice 9). Public read when status='active'; can_moderate() writes.
// ---------------------------------------------------------------------------
export const blueprintCollections = pgTable(
  'blueprint_collections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    descriptionMd: text('description_md'),
    coverBucket: text('cover_bucket'),
    coverKey: text('cover_key'),
    coverVisibility: text('cover_visibility'),
    curatedBy: uuid('curated_by').notNull(),
    status: text('status').notNull().default('draft'),
    position: integer('position').notNull().default(0),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxStatusPosition: index('blueprint_collections_status_position_idx').on(t.status, t.position),
  }),
);

export type BlueprintCollection = typeof blueprintCollections.$inferSelect;
export type NewBlueprintCollection = typeof blueprintCollections.$inferInsert;

export const blueprintCollectionItems = pgTable(
  'blueprint_collection_items',
  {
    collectionId: uuid('collection_id').notNull(),
    blueprintContentId: uuid('blueprint_content_id').notNull(),
    position: integer('position').notNull().default(0),
    addedBy: uuid('added_by').notNull(),
    addedAt: tstz('added_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.collectionId, t.blueprintContentId] }),
    idxCollection: index('blueprint_collection_items_collection_idx').on(
      t.collectionId,
      t.position,
    ),
  }),
);

export type BlueprintCollectionItem = typeof blueprintCollectionItems.$inferSelect;
export type NewBlueprintCollectionItem = typeof blueprintCollectionItems.$inferInsert;

// ---------------------------------------------------------------------------
// blueprint_orders — one purchase; snapshots the split pcts + rupee amounts
// (P3.12 Slice 6 / ADR 014 Decisions C+D). Written only by SECURITY DEFINER
// RPCs (blueprint_place_order / _attach_payment / _record_payment).
// ---------------------------------------------------------------------------
export const blueprintOrders = pgTable(
  'blueprint_orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderNo: text('order_no').notNull(),
    buyerId: uuid('buyer_id').notNull(),
    blueprintContentId: uuid('blueprint_content_id').notNull(),
    ngoStakeholderId: uuid('ngo_stakeholder_id').notNull(),
    designerId: uuid('designer_id').notNull(),
    pricingMode: text('pricing_mode').notNull(),
    amountPaise: integer('amount_paise').notNull(),
    ngoPct: integer('ngo_pct').notNull(),
    platformPct: integer('platform_pct').notNull(),
    designerPct: integer('designer_pct').notNull(),
    ngoAmountPaise: integer('ngo_amount_paise').notNull(),
    platformAmountPaise: integer('platform_amount_paise').notNull(),
    designerAmountPaise: integer('designer_amount_paise').notNull(),
    razorpayOrderId: text('razorpay_order_id'),
    razorpayPaymentId: text('razorpay_payment_id'),
    status: text('status').notNull().default('created'),
    promoCode: text('promo_code'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    orderNoKey: unique('blueprint_orders_order_no_key').on(t.orderNo),
    rzpOrderKey: unique('blueprint_orders_razorpay_order_id_key').on(t.razorpayOrderId),
    idxBuyer: index('blueprint_orders_buyer_idx').on(t.buyerId, t.status),
    idxContent: index('blueprint_orders_content_idx').on(t.blueprintContentId),
    idxDesigner: index('blueprint_orders_designer_idx').on(t.designerId),
  }),
);

export type BlueprintOrder = typeof blueprintOrders.$inferSelect;
export type NewBlueprintOrder = typeof blueprintOrders.$inferInsert;

// ---------------------------------------------------------------------------
// blueprint_payment_splits — the 3-way split record (P3.12 Slice 6).
// ---------------------------------------------------------------------------
export const blueprintPaymentSplits = pgTable(
  'blueprint_payment_splits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id').notNull(),
    payeeKind: text('payee_kind').notNull(),
    stakeholderId: uuid('stakeholder_id'),
    payeeAccountRef: text('payee_account_ref'),
    amountPaise: integer('amount_paise').notNull(),
    transferRef: text('transfer_ref'),
    status: text('status').notNull().default('pending'),
    createdAt: tstz('created_at').defaultNow().notNull(),
  },
  (t) => ({
    idxOrder: index('blueprint_payment_splits_order_idx').on(t.orderId),
  }),
);

export type BlueprintPaymentSplit = typeof blueprintPaymentSplits.$inferSelect;
export type NewBlueprintPaymentSplit = typeof blueprintPaymentSplits.$inferInsert;

// ---------------------------------------------------------------------------
// problem_solution_blueprints — M:N problem ↔ solution_blueprint (P3.13 Slice 5)
// ---------------------------------------------------------------------------
export const problemSolutionBlueprints = pgTable(
  'problem_solution_blueprints',
  {
    problemContentId: uuid('problem_content_id').notNull(),
    blueprintContentId: uuid('blueprint_content_id').notNull(),
    role: text('role').notNull().default('recommended'),
    position: integer('position').notNull().default(0),
    addedBy: uuid('added_by').notNull(),
    addedAt: tstz('added_at').defaultNow().notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.problemContentId, t.blueprintContentId] }),
    idxProblem: index('problem_solution_blueprints_problem_idx').on(t.problemContentId, t.position),
    idxBlueprint: index('problem_solution_blueprints_blueprint_idx').on(t.blueprintContentId),
  }),
);

export type ProblemSolutionBlueprint = typeof problemSolutionBlueprints.$inferSelect;
export type NewProblemSolutionBlueprint = typeof problemSolutionBlueprints.$inferInsert;

// ---------------------------------------------------------------------------
// story_details — (P4; type=story)
// ---------------------------------------------------------------------------
export const storyDetails = pgTable('story_details', {
  contentId: uuid('content_id').primaryKey().notNull(),
  kind: text('kind').notNull().default('success'),
  actionCircleId: uuid('action_circle_id'),
  problemContentId: uuid('problem_content_id'),
  metrics: jsonb('metrics').default({}).notNull(),
  capturedAt: tstz('captured_at'),
  isFinal: boolean('is_final').notNull().default(false),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type StoryDetails = typeof storyDetails.$inferSelect;
export type NewStoryDetails = typeof storyDetails.$inferInsert;

// ---------------------------------------------------------------------------
// inspiration_details
// ---------------------------------------------------------------------------
export const inspirationDetails = pgTable('inspiration_details', {
  contentId: uuid('content_id').primaryKey().notNull(),
  sourceUrl: text('source_url'),
  sourcePlatform: text('source_platform'),
  sourceCreatorHandle: text('source_creator_handle'),
  sourceLanguage: text('source_language'),
  sourceThumbnailBucket: text('source_thumbnail_bucket'),
  sourceThumbnailKey: text('source_thumbnail_key'),
  sourceThumbnailVisibility: text('source_thumbnail_visibility'),
  inspiresSolutionId: uuid('inspires_solution_id'),
  workflowState: text('workflow_state').notNull().default('draft'),
  verifiedBy: uuid('verified_by'),
  verifiedAt: tstz('verified_at'),
  createdAt: tstz('created_at').defaultNow().notNull(),
  updatedAt: tstz('updated_at').defaultNow().notNull(),
});

export type InspirationDetails = typeof inspirationDetails.$inferSelect;
export type NewInspirationDetails = typeof inspirationDetails.$inferInsert;

// ---------------------------------------------------------------------------
// content_duplicate_suggestions (RENAME ← post_duplicate_suggestions)
// ---------------------------------------------------------------------------
export const contentDuplicateSuggestions = pgTable(
  'content_duplicate_suggestions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contentId: uuid('content_id').notNull(),
    suggestedCanonicalId: uuid('suggested_canonical_id').notNull(),
    score: numeric('score', { precision: 6, scale: 4 }),
    source: text('source').notNull().default('heuristic'),
    status: text('status').notNull().default('open'),
    suggestedBy: uuid('suggested_by'),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxContent: index('content_dup_suggestions_content_idx').on(t.contentId),
  }),
);

export type ContentDuplicateSuggestion = typeof contentDuplicateSuggestions.$inferSelect;
export type NewContentDuplicateSuggestion = typeof contentDuplicateSuggestions.$inferInsert;

// ---------------------------------------------------------------------------
// content_features — time-boxed pinning (RENAME ← post_features)
// ---------------------------------------------------------------------------
export const contentFeatures = pgTable(
  'content_features',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contentId: uuid('content_id').notNull(),
    scope: text('scope').notNull(),
    scopeValue: text('scope_value'),
    priority: integer('priority').notNull().default(0),
    startsAt: tstz('starts_at'),
    endsAt: tstz('ends_at'),
    featuredBy: uuid('featured_by').notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxScope: index('content_features_scope_idx').on(t.scope, t.scopeValue),
    idxContent: index('content_features_content_idx').on(t.contentId),
  }),
);

export type ContentFeature = typeof contentFeatures.$inferSelect;
export type NewContentFeature = typeof contentFeatures.$inferInsert;

// ---------------------------------------------------------------------------
// retrospectives — one row per closed problem/mission
// ---------------------------------------------------------------------------
export const retrospectives = pgTable(
  'retrospectives',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    entityType: text('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    outcome: text('outcome').notNull(),
    bodyMd: text('body_md'),
    metrics: jsonb('metrics').default({}).notNull(),
    authoredBy: uuid('authored_by').notNull(),
    authoredAt: tstz('authored_at').defaultNow().notNull(),
    createdAt: tstz('created_at').defaultNow().notNull(),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => ({
    idxEntity: index('retrospectives_entity_idx').on(t.entityType, t.entityId),
  }),
);

export type Retrospective = typeof retrospectives.$inferSelect;
export type NewRetrospective = typeof retrospectives.$inferInsert;
