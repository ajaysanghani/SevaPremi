export const MODELS = {
  reasoning: 'claude-opus-4-7',
  volume: 'claude-haiku-4-5-20251001',
} as const;

export type ModelKey = keyof typeof MODELS;
