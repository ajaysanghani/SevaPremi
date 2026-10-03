import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowLeft, ArrowUpRight, Building2, Lightbulb, PlayCircle, Star } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { routing } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';
import { buildOg } from '@/lib/seo/og';
import { track } from '@sevapremi/analytics';
import { buildPersonJsonLd, jsonLdScript } from '@/lib/seo/person-jsonld';
import { nameInitials, stageLabel, safeHttpUrl } from '@/lib/marketplace/facet-display';
import { ProfileFacetEditLauncher } from '@/components/profile-facet-edit-launcher';
import type { PersonaKey } from '@sevapremi/validators';

function localisedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export const personas: PersonaKey[] = ['sevapremi', 'leader', 'innovator', 'donor'];

type RouteParams = { locale: string; username: string };

async function loadProfile(username: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url')
    .eq('username', username)
    .maybeSingle();
  return data as {
    id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  } | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { locale, username } = await params;
  const profile = await loadProfile(username);
  const displayName = profile?.display_name?.trim() || username;
  const path = `/solution-innovators/${username}`;
  const og = buildOg({
    type: 'page',
    title: `${displayName} — Solution Innovator`,
    description: `${displayName} builds technology powering Solution Blueprints on SevaPremi.`,
    locale,
    path,
  });
  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: localisedPath(locale, path),
      languages: { 'en-IN': localisedPath('en', path) },
    },
    openGraph: { title: og.title, description: og.description, url: og.url, type: 'profile' },
  };
}

export default async function SolutionInnovatorProfilePage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { locale, username } = await params;
  setRequestLocale(locale);

  const supabase = await createClient();
  const profile = await loadProfile(username);
  if (!profile) notFound();

  // RLS returns the facet to anon only when listed; owner/editorial also see drafts.
  const { data: facetRow } = await supabase
    .from('profile_facets')
    .select('status, headline, summary_md, tags, data, featured')
    .eq('profile_id', profile.id)
    .eq('facet_kind', 'innovator')
    .maybeSingle();
  if (!facetRow) notFound();

  const facet = facetRow as {
    status: string;
    headline: string | null;
    summary_md: string | null;
    tags: string[] | null;
    data: Record<string, unknown> | null;
    featured: boolean | null;
  };
  const isListed = facet.status === 'listed';

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isOwner = user?.id === profile.id;
  const canEdit = isOwner || (await isContentAdmin(supabase, user?.id));
  const facetInitial = {
    status: facet.status,
    headline: facet.headline ?? '',
    summary_md: facet.summary_md ?? '',
    tags: facet.tags ?? [],
    data: facet.data ?? {},
  };

  // Blueprints this innovator powers (content !inner drops non-public/anon-hidden).
  const { data: bpRows } = await supabase
    .from('blueprint_innovators')
    .select('blueprint_content_id, content:blueprint_content_id!inner(slug, title, deleted_at)')
    .eq('innovator_profile_id', profile.id)
    .limit(24);

  type BlueprintRow = {
    content: { slug: string; title: string | null; deleted_at: string | null } | null;
  };
  const poweredBlueprints = ((bpRows ?? []) as unknown as BlueprintRow[])
    .map((r) => r.content)
    .filter((c): c is { slug: string; title: string | null; deleted_at: string | null } =>
      Boolean(c && !c.deleted_at),
    );

  const displayName = profile.display_name?.trim() || profile.username;
  const tags = (facet.tags ?? []).filter(Boolean);
  const data = facet.data ?? {};
  const ventureName = (data.venture_name as string | null)?.trim() || null;
  const stage = stageLabel((data.stage as string) ?? null);
  const website = safeHttpUrl(data.website as string | null);
  const demoUrl = safeHttpUrl(data.demo_url as string | null);
  const foundedYear = typeof data.founded_year === 'number' ? data.founded_year : null;

  void track({
    event: 'innovator_profile_viewed',
    locale,
    entity_type: 'profile',
    entity_id: profile.id,
    stage: 'solution_marketplace',
    viewer_personas: [],
  });

  const person = buildPersonJsonLd({
    username: profile.username,
    name: displayName,
    tagline: facet.headline,
    imageUrl: profile.avatar_url,
    locale,
  });
  person.url = `${BASE_URL}${localisedPath(locale, `/solution-innovators/${profile.username}`)}`;
  person['@id'] = person.url;
  if (tags.length) person.knowsAbout = tags;
  if (ventureName) {
    person.worksFor = {
      '@type': 'Organization',
      name: ventureName,
      ...(website ? { url: website } : {}),
    };
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(person) }}
      />

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link
          href="/solution-innovators"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All innovators
        </Link>

        {!isListed && (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
            This innovator profile isn&apos;t listed publicly yet — only you can see this preview.
          </p>
        )}

        <header className="mt-5 flex items-start gap-4">
          <span
            className="grid size-16 shrink-0 place-items-center rounded-full bg-amber-50 text-lg font-semibold text-amber-700"
            aria-hidden="true"
          >
            {nameInitials(displayName)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sevapremi-ink text-2xl font-semibold tracking-tight">
                {displayName}
              </h1>
              {facet.featured && (
                <span className="bg-saffron-50 text-saffron-700 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold">
                  <Star className="h-3 w-3" aria-hidden="true" />
                  Featured
                </span>
              )}
            </div>
            <Link
              href={`/u/${profile.username}` as never}
              className="text-sm text-gray-400 hover:underline"
            >
              @{profile.username}
            </Link>
            {facet.headline && (
              <p className="text-sevapremi-ink mt-2 text-base font-medium">{facet.headline}</p>
            )}
          </div>
          {canEdit && (
            <ProfileFacetEditLauncher
              targetProfileId={profile.id}
              locale={locale}
              facetKind="innovator"
              initial={facetInitial}
            />
          )}
        </header>

        {/* Venture facts */}
        {(ventureName || stage || foundedYear || website || demoUrl) && (
          <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {ventureName && (
                <span className="text-sevapremi-ink inline-flex items-center gap-1.5 font-semibold">
                  <Building2 className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  {ventureName}
                </span>
              )}
              {stage && (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                  {stage}
                </span>
              )}
              {foundedYear && <span className="text-xs text-gray-500">Founded {foundedYear}</span>}
            </div>
            {(website || demoUrl) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {website && (
                  <a
                    href={website}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
                  >
                    Visit website
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
                {demoUrl && (
                  <a
                    href={demoUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
                  >
                    <PlayCircle className="h-4 w-4" aria-hidden="true" />
                    Watch demo
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {/* Technology summary */}
        {facet.summary_md && (
          <section aria-labelledby="about" className="mt-8">
            <h2 id="about" className="text-sevapremi-ink text-sm font-semibold">
              The technology
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-600">
              {facet.summary_md}
            </p>
          </section>
        )}

        {/* Sectors */}
        {tags.length > 0 && (
          <section aria-labelledby="sectors" className="mt-8">
            <h2 id="sectors" className="text-sevapremi-ink text-sm font-semibold">
              Sectors
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2" role="list">
              {tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-600"
                >
                  {tag}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Blueprints powered */}
        <section aria-labelledby="powered" className="mt-8">
          <h2 id="powered" className="text-sevapremi-ink text-sm font-semibold">
            Blueprints powered by {displayName}
          </h2>
          {poweredBlueprints.length === 0 ? (
            <p className="mt-2 text-sm text-gray-500">No blueprints credited yet.</p>
          ) : (
            <ul className="mt-3 space-y-2" role="list">
              {poweredBlueprints.map((b) => (
                <li key={b.slug}>
                  <Link
                    href={`/solution-blueprints/${b.slug}` as never}
                    className="group flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm transition hover:border-[rgb(var(--brand-300))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
                  >
                    <Lightbulb className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                    <span className="text-sevapremi-ink font-medium group-hover:underline">
                      {b.title ?? b.slug}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
