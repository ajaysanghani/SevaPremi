import { z } from 'zod';

// Input to credit an innovator (a listed-innovator profile) on a blueprint
// (P3.13 Slice 8). The DB INSERT RLS enforces that the caller is the blueprint
// author AND the target has a listed innovator facet; this only validates shape.
export const blueprintInnovatorInput = z.object({
  innovator_profile_id: z.string().uuid('Must be a valid profile UUID'),
});

export type BlueprintInnovatorInput = z.infer<typeof blueprintInnovatorInput>;

// Public shape of a "powered by" innovator as returned by the detail-page query.
export type BlueprintInnovatorPublic = {
  innovator_profile_id: string;
  username: string;
  display_name: string | null;
  venture_name: string | null;
};

// Shape returned by the searchListedInnovators server action.
export type ListedInnovatorResult = {
  profile_id: string;
  username: string;
  display_name: string | null;
  headline: string | null;
  venture_name: string | null;
};
