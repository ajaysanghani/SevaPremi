import { z } from 'zod';

export const waitlistInput = z.object({
  email: z.string().email(),
  topic: z.string().min(1).max(64),
  locale: z.string().max(8).optional(),
});

export type WaitlistInput = z.infer<typeof waitlistInput>;
