import { z } from 'zod';

export const featureRequestStatus = z.enum(['new', 'triaged', 'planned', 'shipped', 'declined']);
export type FeatureRequestStatus = z.infer<typeof featureRequestStatus>;

export const featureRequestInput = z.object({
  title: z
    .string()
    .min(5, 'Title must be at least 5 characters')
    .max(120, 'Title must be at most 120 characters'),
  body: z
    .string()
    .min(10, 'Description must be at least 10 characters')
    .max(4000, 'Description must be at most 4000 characters'),
});
export type FeatureRequestInput = z.infer<typeof featureRequestInput>;

export type FeatureRequest = {
  id: string;
  title: string;
  body: string;
  locale: string;
  requester_display_name: string;
  status: FeatureRequestStatus;
  vote_count: number;
  created_at: string;
  updated_at: string;
};
