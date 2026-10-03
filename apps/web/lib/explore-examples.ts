import { createPublicClient } from '@/lib/supabase/server';

/**
 * One real, public example item per module for the /explore Module Guide —
 * "Example: <title> →" links that prove each module is alive. Fetched with the
 * cookieless public client so /explore stays statically ISR-rendered. Every
 * failure path resolves to null: the guide simply omits the example link.
 */

export type ExampleLink = { href: string; title: string };

export type ExploreExamples = {
  problem: ExampleLink | null;
  blueprint: ExampleLink | null;
  circle: ExampleLink | null;
  mission: ExampleLink | null;
  event: ExampleLink | null;
  story: ExampleLink | null;
};

type PublicClient = ReturnType<typeof createPublicClient>;

// content_i18n rows come back as an array; pick the request locale, then en,
// then whatever exists (same fallback the home carousels use).
function pickTitle(i18n: unknown, locale: string): string | null {
  const rows: Array<{ locale: string; title: string }> = Array.isArray(i18n)
    ? (i18n as Array<{ locale: string; title: string }>)
    : i18n
      ? [i18n as { locale: string; title: string }]
      : [];
  const hit =
    rows.find((r) => r.locale === locale) ?? rows.find((r) => r.locale === 'en') ?? rows[0];
  return hit?.title ?? null;
}

// A missing example link is indistinguishable from an empty table unless the
// PostgREST error is logged — schema drift on prod must stay observable.
function logQueryError(scope: string, error: unknown): void {
  if (error) console.error(`[explore-examples] ${scope} query failed`, JSON.stringify(error));
}

async function topContent(
  supabase: PublicClient,
  type: 'problem' | 'story',
  locale: string,
  basePath: string,
): Promise<ExampleLink | null> {
  const { data, error } = await supabase
    .from('content')
    .select('slug, verify_count, content_i18n ( locale, title )')
    .eq('type', type)
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null)
    .order('verify_count', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  logQueryError(type, error);
  if (!data?.slug) return null;
  const title = pickTitle(data.content_i18n, locale);
  return title ? { href: `${basePath}/${data.slug as string}`, title } : null;
}

async function topBlueprint(supabase: PublicClient): Promise<ExampleLink | null> {
  const { data, error } = await supabase
    .from('blueprint_card_view')
    .select('slug, title')
    .eq('workflow_state', 'active')
    .order('action_circle_count', { ascending: false })
    .order('adopted_count', { ascending: false })
    .limit(1)
    .maybeSingle();
  logQueryError('blueprint', error);
  return data?.slug && data.title
    ? { href: `/solution-blueprints/${data.slug as string}`, title: data.title as string }
    : null;
}

async function topCircle(supabase: PublicClient): Promise<ExampleLink | null> {
  // Same status gate as the /action-circles listing (get-public-action-circles)
  // — the showcase example must never be a circle the directory itself hides.
  const { data, error } = await supabase
    .from('action_circles')
    .select('slug, name')
    .eq('visibility', 'public')
    .in('status', ['recruiting', 'running', 'stalled'])
    .order('member_count', { ascending: false })
    .limit(1)
    .maybeSingle();
  logQueryError('circle', error);
  return data?.slug && data.name
    ? { href: `/action-circles/${data.slug as string}`, title: data.name as string }
    : null;
}

async function topMission(supabase: PublicClient): Promise<ExampleLink | null> {
  const { data, error } = await supabase
    .from('missions')
    .select('slug, name')
    .eq('visibility', 'public')
    .neq('status', 'draft')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  logQueryError('mission', error);
  return data?.slug && data.name
    ? { href: `/missions/${data.slug as string}`, title: data.name as string }
    : null;
}

async function nextEvent(supabase: PublicClient): Promise<ExampleLink | null> {
  const { data, error } = await supabase
    .from('events')
    .select('slug, title')
    .eq('visibility', 'public')
    .eq('status', 'scheduled')
    .gte('starts_at', new Date().toISOString())
    .order('starts_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  logQueryError('event', error);
  return data?.slug && data.title
    ? { href: `/sneh-milan/${data.slug as string}`, title: data.title as string }
    : null;
}

const EMPTY: ExploreExamples = {
  problem: null,
  blueprint: null,
  circle: null,
  mission: null,
  event: null,
  story: null,
};

export async function getExploreExamples(locale: string): Promise<ExploreExamples> {
  try {
    const supabase = createPublicClient();
    const [problem, blueprint, circle, mission, event, story] = await Promise.all([
      topContent(supabase, 'problem', locale, '/problems'),
      topBlueprint(supabase),
      topCircle(supabase),
      topMission(supabase),
      nextEvent(supabase),
      topContent(supabase, 'story', locale, '/stories'),
    ]);
    return { problem, blueprint, circle, mission, event, story };
  } catch (err) {
    console.error('[explore-examples] fetch failed', err);
    return EMPTY;
  }
}
