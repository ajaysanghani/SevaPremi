import { z } from 'zod';

// P3.13 Slice 6 (ADR 015) — opt-in member facets in ONE table, keyed by facet_kind.
// Common envelope fields are real columns; facet-specific long-tail is `data jsonb`,
// validated by this discriminated union. New facet kinds (mentor, donor…) = a CHECK
// value + a variant here + a route — no migration.
// P4 Slice D (ADR 018) adds 'purpose' — a CONTENT facet, not a role facet.
export const FACET_KINDS = ['expert', 'innovator', 'purpose'] as const;
export type FacetKind = (typeof FACET_KINDS)[number];
export const facetKind = z.enum(FACET_KINDS);

// Role facets set a persona when they flip to 'listed'. 'purpose' is excluded by
// design (ADR 018): it must never feed persona derivation or onboarding (ADR 008).
export const ROLE_FACET_KINDS = ['expert', 'innovator'] as const;
export type RoleFacetKind = (typeof ROLE_FACET_KINDS)[number];
export function isRoleFacetKind(kind: FacetKind): kind is RoleFacetKind {
  return (ROLE_FACET_KINDS as readonly string[]).includes(kind);
}

export const FACET_STATUSES = ['draft', 'listed', 'hidden'] as const;
export type FacetStatus = (typeof FACET_STATUSES)[number];
export const facetStatus = z.enum(FACET_STATUSES);

export const FACET_KIND_LABELS: Record<FacetKind, string> = {
  expert: 'Expert',
  innovator: 'Innovator',
  purpose: 'Purpose',
};

// facet_kind → the profiles.personas key set (idempotently) when a facet flips to
// 'listed'. Both are seeded individual personas in persona_definitions. Keyed on
// RoleFacetKind so 'purpose' can never be looked up here (ADR 018).
export const FACET_PERSONA: Record<RoleFacetKind, 'expert' | 'innovator'> = {
  expert: 'expert',
  innovator: 'innovator',
};

export const EXPERT_ENGAGEMENTS = ['pro_bono', 'advisory', 'paid'] as const;
export const INNOVATOR_STAGES = ['idea', 'pilot', 'scaling', 'established'] as const;

export const expertFacetData = z.object({
  engagement_kind: z.enum(EXPERT_ENGAGEMENTS).default('pro_bono'),
  accepting_requests: z.boolean().default(true),
});
export type ExpertFacetData = z.infer<typeof expertFacetData>;

export const innovatorFacetData = z.object({
  venture_name: z.string().trim().max(200).optional(),
  stage: z.enum(INNOVATOR_STAGES).optional(),
  website: z.string().url().optional().or(z.literal('')),
  demo_url: z.string().url().optional().or(z.literal('')),
  founded_year: z.number().int().min(1900).max(2100).optional(),
});
export type InnovatorFacetData = z.infer<typeof innovatorFacetData>;

// ---------------------------------------------------------------------------
// 'purpose' facet data (ADR 018) — the complete envelope, enumerated up front
// and shipped incrementally over Slices D/E/F. Every object is .strict() so
// unexpected keys (and with them any Hard Rule 10 PII field) are rejected
// rather than silently stored. All arrays bounded max 20 × 200 chars,
// mirroring the expert/innovator caps.
// ---------------------------------------------------------------------------

const purposeItem = z.string().trim().min(1).max(200);
const purposeList = z.array(purposeItem).max(20);

const purposeIdentityExtras = z
  .object({
    life_purpose: z.string().trim().max(500).optional(),
    occupation: z.string().trim().max(200).optional(),
    languages: purposeList.optional(),
  })
  .strict();

const purposeLearning = z
  .object({
    topics_learning: purposeList.optional(),
    topics_wanted: purposeList.optional(),
    skills_have: purposeList.optional(),
    skills_wanted: purposeList.optional(),
    books: purposeList.optional(),
    mentors_freeform: purposeList.optional(),
  })
  .strict();

const purposeInspirations = z
  .object({
    people: z
      .array(
        z
          .object({
            name: purposeItem,
            category: purposeItem.optional(),
            note: purposeItem.optional(),
          })
          .strict(),
      )
      .max(20)
      .optional(),
  })
  .strict();

const purposeNature = z
  .object({
    causes: purposeList.optional(),
    practices: purposeList.optional(),
  })
  .strict();

const purposeValues = z
  .object({
    core_values: purposeList.optional(),
    principles: purposeList.optional(),
    habits: purposeList.optional(),
  })
  .strict();

const purposeLifestyle = z
  .object({
    hobbies: purposeList.optional(),
    sports: purposeList.optional(),
    practices: purposeList.optional(),
    music: purposeList.optional(),
    travel_style: purposeList.optional(),
    food: purposeList.optional(),
  })
  .strict();

const purposeWishlist = z
  .object({
    dreams: purposeList.optional(),
    bucket_list: purposeList.optional(),
    life_goals: purposeList.optional(),
    legacy: z.string().trim().max(500).optional(),
  })
  .strict();

const purposeCommunitiesExtras = z
  .object({
    loved_living_in: purposeList.optional(),
    aspire_to_live_in: purposeList.optional(),
    online: purposeList.optional(),
  })
  .strict();

// The 8 content sections stored in `data`, in the canonical page order.
export const PURPOSE_SECTION_KEYS = [
  'identity_extras',
  'learning',
  'inspirations',
  'nature',
  'values',
  'lifestyle',
  'wishlist',
  'communities_extras',
] as const;
export type PurposeSectionKey = (typeof PURPOSE_SECTION_KEYS)[number];

const visibilityValue = z.enum(['public', 'private']);
export type PurposeVisibilityValue = z.infer<typeof visibilityValue>;

// Per-section show-on-profile map. Content-section keys plus render toggles for
// the reuse-only profile sections (those toggles only control whether the page
// section renders — follows/memberships stay public elsewhere, ADR 007/008).
// A missing key means PRIVATE: per-section visibility is opt-in (ADR 018).
export const purposeVisibilityMap = z
  .object({
    identity_extras: visibilityValue.optional(),
    learning: visibilityValue.optional(),
    inspirations: visibilityValue.optional(),
    nature: visibilityValue.optional(),
    values: visibilityValue.optional(),
    lifestyle: visibilityValue.optional(),
    wishlist: visibilityValue.optional(),
    communities_extras: visibilityValue.optional(),
    problems_section: visibilityValue.optional(),
    solution_contribution_section: visibilityValue.optional(),
    communities_section: visibilityValue.optional(),
    contribution_section: visibilityValue.optional(),
  })
  .strict();
export type PurposeVisibilityMap = z.infer<typeof purposeVisibilityMap>;

export const purposeFacetData = z
  .object({
    identity_extras: purposeIdentityExtras.optional(),
    learning: purposeLearning.optional(),
    inspirations: purposeInspirations.optional(),
    nature: purposeNature.optional(),
    values: purposeValues.optional(),
    lifestyle: purposeLifestyle.optional(),
    wishlist: purposeWishlist.optional(),
    communities_extras: purposeCommunitiesExtras.optional(),
    visibility: purposeVisibilityMap.default({}),
  })
  .strict();
export type PurposeFacetData = z.infer<typeof purposeFacetData>;

// Per-section save input for the /u/[username] edit-in-place editors. One
// section per save; the server action merges into the row's `data`, revalidates
// the WHOLE merged object against purposeFacetData, and derives row status from
// the visibility map ('listed' iff ≥1 section is public).
export const purposeSectionSaveInput = z.discriminatedUnion('section', [
  z.object({
    section: z.literal('identity_extras'),
    data: purposeIdentityExtras,
    show_on_profile: z.boolean(),
  }),
  z.object({ section: z.literal('learning'), data: purposeLearning, show_on_profile: z.boolean() }),
  z.object({
    section: z.literal('inspirations'),
    data: purposeInspirations,
    show_on_profile: z.boolean(),
  }),
  z.object({ section: z.literal('nature'), data: purposeNature, show_on_profile: z.boolean() }),
  z.object({ section: z.literal('values'), data: purposeValues, show_on_profile: z.boolean() }),
  z.object({
    section: z.literal('lifestyle'),
    data: purposeLifestyle,
    show_on_profile: z.boolean(),
  }),
  z.object({ section: z.literal('wishlist'), data: purposeWishlist, show_on_profile: z.boolean() }),
  z.object({
    section: z.literal('communities_extras'),
    data: purposeCommunitiesExtras,
    show_on_profile: z.boolean(),
  }),
]);
export type PurposeSectionSaveInput = z.infer<typeof purposeSectionSaveInput>;

// Visibility-only flip for the section-header "Show on profile" switch. No
// data payload; the whole-row write it triggers is still serialised against
// concurrent saves by the updated_at version check in the server action.
export const purposeVisibilitySaveInput = z
  .object({
    section: z.enum(PURPOSE_SECTION_KEYS),
    show_on_profile: z.boolean(),
  })
  .strict();
export type PurposeVisibilitySaveInput = z.infer<typeof purposeVisibilitySaveInput>;

// label → url map. Empty string allowed so a half-filled form still validates.
const linksSchema = z.record(z.string().url().or(z.literal(''))).default({});

const envelope = {
  status: facetStatus.default('draft'),
  headline: z.string().trim().max(200).optional(),
  summary_md: z.string().max(5000).optional(),
  tags: z.array(z.string().trim().min(1).max(50)).max(20).default([]),
  links: linksSchema,
};

// Role facets ONLY — deliberately no 'purpose' arm. The purpose facet has a
// single writer (u/[username]/purpose-actions.ts) that derives row status from
// the visibility map (ADR 018); accepting 'purpose' here would let a caller
// set status/envelope fields directly and bypass that privacy contract.
export const profileFacetUpsertInput = z.discriminatedUnion('facet_kind', [
  z.object({
    facet_kind: z.literal('expert'),
    ...envelope,
    data: expertFacetData.default({ engagement_kind: 'pro_bono', accepting_requests: true }),
  }),
  z.object({
    facet_kind: z.literal('innovator'),
    ...envelope,
    data: innovatorFacetData.default({}),
  }),
]);
export type ProfileFacetUpsertInput = z.infer<typeof profileFacetUpsertInput>;
