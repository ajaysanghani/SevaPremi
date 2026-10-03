import { anthropic } from '../client';
import { MODELS } from '../models';

export type InspirationExtractInput = {
  source_url: string;
};

export type InspirationExtractOutput = {
  source_platform:
    | 'youtube'
    | 'x'
    | 'news'
    | 'blog'
    | 'facebook'
    | 'instagram'
    | 'tiktok'
    | 'other';
  source_creator_handle: string | null;
  source_language: string | null;
  source_thumbnail_url: string | null;
  cost_usd: number;
  input_tokens: number;
  output_tokens: number;
  model: string;
  latency_ms: number;
};

const PLATFORM_VALUES = [
  'youtube',
  'x',
  'news',
  'blog',
  'facebook',
  'instagram',
  'tiktok',
  'other',
] as const;
type Platform = (typeof PLATFORM_VALUES)[number];

const SYSTEM_PROMPT =
  'You are a metadata extractor for civic inspiration content. Given a URL, determine the source platform and extract what metadata you can infer from the URL structure alone. Do not attempt to fetch the URL. Respond ONLY with a JSON object, no markdown fences.';

export async function extractInspirationMetadata(
  input: InspirationExtractInput,
): Promise<InspirationExtractOutput> {
  const client = anthropic();
  const { source_url } = input;

  const userPrompt = `URL: ${source_url}

Infer from the URL structure:
- source_platform: one of: youtube, x, news, blog, facebook, instagram, tiktok, other
- source_creator_handle: channel name, username, or author handle if visible in the URL, else null
- source_language: ISO 639-1 code inferred from URL patterns (e.g. subdomain, path segment), else null
- source_thumbnail_url: for YouTube only, construct https://img.youtube.com/vi/{VIDEO_ID}/hqdefault.jpg; else null

Respond with exactly this shape:
{"source_platform":"...","source_creator_handle":null,"source_language":null,"source_thumbnail_url":null}`;

  const t0 = Date.now();
  const response = await client.messages.create({
    model: MODELS.volume,
    max_tokens: 256,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userPrompt }],
  });
  const latency_ms = Date.now() - t0;

  const rawText = response.content[0]?.type === 'text' ? response.content[0].text.trim() : '{}';

  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    // All fields stay null; platform falls back to URL heuristic below
  }

  const input_tokens = response.usage.input_tokens;
  const output_tokens = response.usage.output_tokens;
  // Haiku 4.5 pricing: $0.80/M input, $4.00/M output
  const cost_usd = input_tokens * 0.0000008 + output_tokens * 0.000004;

  const platform: Platform = PLATFORM_VALUES.includes(parsed.source_platform as Platform)
    ? (parsed.source_platform as Platform)
    : detectPlatformFromUrl(source_url);

  return {
    source_platform: platform,
    source_creator_handle:
      typeof parsed.source_creator_handle === 'string' ? parsed.source_creator_handle : null,
    source_language: typeof parsed.source_language === 'string' ? parsed.source_language : null,
    source_thumbnail_url:
      typeof parsed.source_thumbnail_url === 'string' ? parsed.source_thumbnail_url : null,
    cost_usd,
    input_tokens,
    output_tokens,
    model: MODELS.volume,
    latency_ms,
  };
}

function detectPlatformFromUrl(url: string): Platform {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) return 'youtube';
    if (hostname.includes('twitter.com') || hostname.includes('x.com')) return 'x';
    if (hostname.includes('facebook.com') || hostname.includes('fb.com')) return 'facebook';
    if (hostname.includes('instagram.com')) return 'instagram';
    if (hostname.includes('tiktok.com')) return 'tiktok';
  } catch {
    // Malformed URL — form-level validation already guards this
  }
  return 'other';
}
