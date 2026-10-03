import { z } from 'zod';

export const submitIdeaSchema = z.object({
  parentProblemId: z.string().uuid(),
  summaryMd: z.string().min(10).max(4000),
});

export type SubmitIdea = z.infer<typeof submitIdeaSchema>;
