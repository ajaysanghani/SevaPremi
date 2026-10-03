import { anthropic } from '../client';
import { MODELS } from '../models';

export type SocialDraftInput = {
  story_post_id: string | null;
  story_title: string;
  story_body_md: string;
  locale: string;
};

export type InstagramSlide = {
  caption: string;
};

export type SocialDraftOutput = {
  instagram_carousel: InstagramSlide[];
  x_thread: string[];
  linkedin_long: string;
  cost_usd: number;
  input_tokens: number;
  output_tokens: number;
  model: string;
  latency_ms: number;
};

const SYSTEM_PROMPT = `You are a civic-media social content writer for SevaPremi — a problem-resolution platform for Indian communities. Your drafts are calm, factual, and grounded in community action. Avoid sensationalism, anger amplification, and perpetrator naming. Write in the locale specified.

Respond ONLY with a valid JSON object — no markdown fences, no explanation.`;

export async function draftSocialPosts(input: SocialDraftInput): Promise<SocialDraftOutput> {
  const { story_title, story_body_md, locale } = input;
  const client = anthropic();

  const userPrompt = `Story title: ${story_title}
Locale: ${locale}

Story body (markdown):
${story_body_md}

Generate social media drafts in the story's locale (${locale}). Return exactly this JSON shape:
{
  "instagram_carousel": [
    {"caption": "Slide 1 caption (max 150 chars)"},
    {"caption": "Slide 2 caption (max 150 chars)"},
    {"caption": "Slide 3 caption (max 150 chars)"},
    {"caption": "Slide 4 caption (max 150 chars)"},
    {"caption": "Slide 5 caption (max 150 chars)"}
  ],
  "x_thread": [
    "Tweet 1 (max 280 chars) — hook",
    "Tweet 2 (max 280 chars) — context",
    "Tweet 3 (max 280 chars) — outcome or CTA"
  ],
  "linkedin_long": "300–500 word professional summary for LinkedIn"
}

Instagram: 5 slides, each ≤150 chars. No hashtags. Warm, specific, action-grounded.
X/Twitter: 3–5 tweets. First is the hook. Last has a call to action.
LinkedIn: 300–500 words. Professional tone. Start with the problem, end with the outcome.`;

  const t0 = Date.now();
  const response = await client.messages.create({
    model: MODELS.volume,
    max_tokens: 1500,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userPrompt }],
  });
  const latency_ms = Date.now() - t0;

  const rawText = response.content[0]?.type === 'text' ? response.content[0].text.trim() : '{}';

  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    // Fallback to empty structure; caller will still write the raw text to ai_suggestions
  }

  const instagram_carousel = Array.isArray(parsed.instagram_carousel)
    ? (parsed.instagram_carousel as InstagramSlide[]).filter((s) => typeof s?.caption === 'string')
    : [];

  const x_thread = Array.isArray(parsed.x_thread)
    ? (parsed.x_thread as string[]).filter((t) => typeof t === 'string')
    : [];

  const linkedin_long = typeof parsed.linkedin_long === 'string' ? parsed.linkedin_long : rawText;

  const input_tokens = response.usage.input_tokens;
  const output_tokens = response.usage.output_tokens;
  // Haiku 4.5 pricing: $0.80/M input, $4.00/M output
  const cost_usd = input_tokens * 0.0000008 + output_tokens * 0.000004;

  return {
    instagram_carousel,
    x_thread,
    linkedin_long,
    cost_usd,
    input_tokens,
    output_tokens,
    model: MODELS.volume,
    latency_ms,
  };
}
