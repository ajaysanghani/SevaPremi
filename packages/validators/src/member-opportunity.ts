import { z } from 'zod';

// P4 Slice G (ADR 019) — per-item "opportunities sought" asks. One row per
// (profile_id, seeking_kind); seeking_kind names what the member is LOOKING
// FOR, the bounded description carries the specifics. Kind/status/visibility
// sets mirror the member_opportunities CHECK constraints
// (supabase/migrations/20260707000002_p4_member_opportunities.sql) — change
// both in the same PR (Hard Rule 2). Opportunities never feed persona
// derivation or onboarding (ADR 008).

export const SEEKING_KINDS = [
  'co_founder',
  'mentor',
  'volunteer',
  'intern',
  'employment',
  'funding',
  'collaborator',
] as const;
export type SeekingKind = (typeof SEEKING_KINDS)[number];
export const seekingKind = z.enum(SEEKING_KINDS);

export const SEEKING_KIND_LABELS: Record<SeekingKind, string> = {
  co_founder: 'Co-founder',
  mentor: 'Mentor',
  volunteer: 'Volunteering',
  intern: 'Internship',
  employment: 'Employment',
  funding: 'Funding',
  collaborator: 'Collaborators',
};

// 'active' is the only publicly readable status (RLS); 'fulfilled' stays as
// the owner's own record. Withdrawal is DELETE; pausing is visibility='private'.
export const OPPORTUNITY_STATUSES = ['active', 'fulfilled'] as const;
export type OpportunityStatus = (typeof OPPORTUNITY_STATUSES)[number];
export const opportunityStatus = z.enum(OPPORTUNITY_STATUSES);

export const OPPORTUNITY_VISIBILITIES = ['public', 'private'] as const;
export type OpportunityVisibility = (typeof OPPORTUNITY_VISIBILITIES)[number];
export const opportunityVisibility = z.enum(OPPORTUNITY_VISIBILITIES);

const opportunityDescription = z
  .string()
  .trim()
  .min(1, 'Say a line about what you are looking for.')
  .max(500, 'Keep it under 500 characters.');

// Whole-item save (insert or edit) from the owner's profile editor. Status is
// deliberately absent: edits never resurrect or fulfil an ask by accident —
// new rows get the DB default 'active', flips go through the status input.
export const memberOpportunitySaveInput = z
  .object({
    seeking_kind: seekingKind,
    description: opportunityDescription,
    visibility: opportunityVisibility.default('private'),
  })
  .strict();
export type MemberOpportunitySaveInput = z.infer<typeof memberOpportunitySaveInput>;

// "Mark fulfilled" / "Reopen" — never touches the description.
export const memberOpportunityStatusInput = z
  .object({ seeking_kind: seekingKind, status: opportunityStatus })
  .strict();
export type MemberOpportunityStatusInput = z.infer<typeof memberOpportunityStatusInput>;

export const memberOpportunityDeleteInput = z.object({ seeking_kind: seekingKind }).strict();
export type MemberOpportunityDeleteInput = z.infer<typeof memberOpportunityDeleteInput>;
