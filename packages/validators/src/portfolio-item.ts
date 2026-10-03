import { z } from 'zod';

// P4 Slice H (ADR 020) — self-curated portfolio items ("evidence of work").
// Many rows per (profile_id, kind), addressed by their own uuid — unlike
// member_opportunities' one-per-kind idiom. Kind/visibility sets and the
// title/description/url bounds mirror the portfolio_items CHECK constraints
// (supabase/migrations/20260710000001_p4_portfolio_items.sql) — change both
// in the same PR (Hard Rule 2). Portfolio never feeds persona derivation or
// onboarding (ADR 008).

export const PORTFOLIO_KINDS = [
  'project',
  'article',
  'video',
  'talk',
  'research',
  'award',
  'certification',
] as const;
export type PortfolioKind = (typeof PORTFOLIO_KINDS)[number];
export const portfolioKind = z.enum(PORTFOLIO_KINDS);

export const PORTFOLIO_KIND_LABELS: Record<PortfolioKind, string> = {
  project: 'Project',
  article: 'Article',
  video: 'Video',
  talk: 'Talk',
  research: 'Research',
  award: 'Award',
  certification: 'Certification',
};

export const PORTFOLIO_VISIBILITIES = ['public', 'private'] as const;
export type PortfolioVisibility = (typeof PORTFOLIO_VISIBILITIES)[number];
export const portfolioVisibility = z.enum(PORTFOLIO_VISIBILITIES);

// Also enforced in the DB (BEFORE INSERT trigger) — the UI hides "Add" at the
// cap; the trigger backstops it.
export const MAX_PORTFOLIO_ITEMS = 20;

const portfolioTitle = z
  .string()
  .trim()
  .min(1, 'Give this item a title.')
  .max(120, 'Keep the title under 120 characters.');

const portfolioDescription = z
  .string()
  .trim()
  .min(1, 'Add a line or leave the description blank.')
  .max(500, 'Keep it under 500 characters.');

const portfolioUrl = z
  .string()
  .trim()
  .url('Enter a full link, like https://example.org/my-work.')
  .max(500, 'Keep the link under 500 characters.')
  .regex(/^https?:\/\//, 'Links must start with http:// or https://.');

// YYYY-MM-DD from <input type="date">; must be a real calendar date in a
// sane range (the UTC suffix keeps the existence check timezone-proof).
const portfolioHappenedOn = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the date picker.')
  // V8 rolls impossible dates over (Feb 31 → Mar 3) instead of returning
  // Invalid Date, so existence is checked by UTC round-trip, not by NaN.
  .refine((v) => {
    const [y, m, d] = v.split('-').map(Number);
    const dt = new Date(Date.UTC(y!, m! - 1, d!));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m! - 1 && dt.getUTCDate() === d;
  }, 'That date does not exist.')
  .refine((v) => v >= '1900-01-01' && v <= '2100-12-31', 'Enter a real year.');

// Whole-item save from the owner's profile editor: insert when `id` is
// absent, edit the caller's own row when present. Optional fields are omitted
// (never '') — the editor converts empty inputs to undefined before calling
// the action, and the action stores them as NULL.
export const portfolioItemSaveInput = z
  .object({
    id: z.string().uuid().optional(),
    kind: portfolioKind,
    title: portfolioTitle,
    description: portfolioDescription.optional(),
    url: portfolioUrl.optional(),
    happened_on: portfolioHappenedOn.optional(),
    visibility: portfolioVisibility.default('private'),
  })
  .strict();
export type PortfolioItemSaveInput = z.infer<typeof portfolioItemSaveInput>;

export const portfolioItemDeleteInput = z.object({ id: z.string().uuid() }).strict();
export type PortfolioItemDeleteInput = z.infer<typeof portfolioItemDeleteInput>;
