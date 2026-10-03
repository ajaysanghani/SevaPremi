// Legacy exports kept for backwards compat; prefer importing from post-enums / post directly
export { PROBLEM_CATEGORIES, PROBLEM_STATUSES } from './post-enums';
export { createProblemSchema, updateProblemStatusSchema } from './post';
export type { CreateProblem, UpdateProblemStatus } from './post';
