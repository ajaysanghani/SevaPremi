import { z } from 'zod';

// Input to add a verified NGO to a blueprint's designation list (ADR 014 Decision D).
// The DB INSERT RLS enforces that stakeholder_id points at a verified NGO;
// this schema only validates the shape.
export const blueprintNgoOptionInput = z.object({
  stakeholder_id: z.string().uuid('Must be a valid stakeholder UUID'),
});

export type BlueprintNgoOptionInput = z.infer<typeof blueprintNgoOptionInput>;

// Public shape of an NGO option as returned by the detail-page query.
export type BlueprintNgoOptionPublic = {
  stakeholder_id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_bucket: string | null;
  logo_key: string | null;
  logo_visibility: string | null;
};

// Shape returned by searchVerifiedNgos server action.
export type VerifiedNgoResult = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  state: string | null;
  district: string | null;
};
