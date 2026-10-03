import Anthropic from '@anthropic-ai/sdk';

let singleton: Anthropic | undefined;

export function anthropic(): Anthropic {
  if (singleton) return singleton;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');
  singleton = new Anthropic({ apiKey });
  return singleton;
}
