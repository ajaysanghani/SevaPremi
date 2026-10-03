// All Claude / agent calls go through this package so every invocation
// can be logged to `ai_interactions`.
//
// Rule: no agent identity has INSERT/UPDATE on domain tables. Agentic
// writes MUST land in `ai_suggestions` for human acceptance. Enforced
// by Postgres RLS.

export * from './client';
export * from './models';
export * from './surfaces/inspiration-extract';
export * from './surfaces/social-drafter';
export * from './surfaces/intent-parse';
export * from './surfaces/embed-mission';
