import { z } from 'zod';

export const subscribeLocalityDigestSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  locality_id: z.string().uuid().or(z.literal('')).optional(),
  consent_marketing: z.boolean(),
  locale: z.string().min(2).max(10),
});

export type SubscribeLocalityDigest = z.infer<typeof subscribeLocalityDigestSchema>;
