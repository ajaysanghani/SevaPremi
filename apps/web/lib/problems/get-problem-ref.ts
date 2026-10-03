import { createPublicClient } from '@/lib/supabase/server';

export type ProblemRef = { id: string; slug: string; title: string };

// Resolve a public problem slug to its content id + display title. Used by the
// /solution-blueprints and /action-circles list views to scope themselves to a single
// problem (the funnel buttons on /problems link in with ?problem=<slug>).
// Anon client + RLS: only public, visible, non-deleted problems resolve.
function pickTitle(i18nRaw: unknown, locale: string, fallback: string): string {
  const i18n = (i18nRaw as Array<{ locale: string; title: string }>) ?? [];
  return (
    i18n.find((x) => x.locale === locale)?.title ??
    i18n.find((x) => x.locale === 'en')?.title ??
    i18n[0]?.title ??
    fallback
  );
}

export async function getProblemRefBySlug(
  slug: string,
  locale: string,
): Promise<ProblemRef | null> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('content')
    .select('id, slug, content_i18n ( locale, title )')
    .eq('type', 'problem')
    .eq('slug', slug)
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null)
    .limit(1)
    .maybeSingle();

  if (!data) return null;
  return {
    id: data.id as string,
    slug: data.slug as string,
    title: pickTitle(data.content_i18n, locale, data.slug as string),
  };
}

// Same as getProblemRefBySlug but keyed by content id — used by the create
// flows (/solution-blueprints/new?from_problem=<id>, /action-circles/new?problem=<id>),
// whose CTAs carry the resolved problem id rather than the slug.
export async function getProblemRefById(id: string, locale: string): Promise<ProblemRef | null> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('content')
    .select('id, slug, content_i18n ( locale, title )')
    .eq('type', 'problem')
    .eq('id', id)
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null)
    .limit(1)
    .maybeSingle();

  if (!data) return null;
  return {
    id: data.id as string,
    slug: data.slug as string,
    title: pickTitle(data.content_i18n, locale, data.slug as string),
  };
}
