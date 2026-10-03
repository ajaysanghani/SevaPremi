import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowLeft, BadgeCheck, ShieldCheck, Sparkles, Star } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { routing } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { isContentAdmin } from '@/lib/auth/roles';
import { buildOg } from '@/lib/seo/og';
import { track } from '@sevapremi/analytics';
import { buildPersonJsonLd, jsonLdScript } from '@/lib/seo/person-jsonld';
import { credentialLabel, engagementLabel, nameInitials } from '@/lib/marketplace/facet-display';
import { ProfileFacetEditLauncher } from '@/components/profile-facet-edit-launcher';
import type { PersonaKey } from '@sevapremi/validators';

function localisedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export const personas: PersonaKey[] = ['sevapremi', 'leader', 'expert', 'influencer'];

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
  const path = `/solution-experts/${username}`;
  const og = buildOg({
    type: 'page',
    title: `${displayName} — Solution Expert`,
    description: `${displayName} is a verified expert on SevaPremi who reviews Solution Blueprints and guides Action Circles.`,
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

export default async function SolutionExpertProfilePage({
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
    .eq('facet_kind', 'expert')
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

  // Badges, verified blueprints, and the public trust score — independent reads.
  const [credRes, blueprintRes, trustRes] = await Promise.all([
    supabase
      .from('authority_credentials')
      .select('kind, scope, verified_at, expires_at, revoked_at')
      .eq('user_id', profile.id),
    supabase
      .from('solution_blueprint_details')
      .select('content_id, verified_at, content:content_id!inner(slug, title, deleted_at)')
      .eq('verified_by', profile.id)
      .eq('status', 'verified')
      .order('verified_at', { ascending: false })
      .limit(12),
    supabase
      .from('user_trust_metrics')
      .select('score, endorsements_received_weighted, badges_count')
      .eq('user_id', profile.id)
      .maybeSingle(),
  ]);

  const now = Date.now();
  const credentials = (
    (credRes.data ?? []) as Array<{
      kind: string;
      scope: string | null;
      expires_at: string | null;
      revoked_at: string | null;
    }>
  ).filter((c) => !c.revoked_at && (!c.expires_at || new Date(c.expires_at).getTime() > now));

  type BlueprintRow = {
    content_id: string;
    content: { slug: string; title: string | null; deleted_at: string | null } | null;
  };
  const verifiedBlueprints = ((blueprintRes.data ?? []) as unknown as BlueprintRow[])
    .map((r) => r.content)
    .filter((c): c is { slug: string; title: string | null; deleted_at: string | null } =>
      Boolean(c && !c.deleted_at),
    );

  const trust = (trustRes.data ?? null) as {
    score: number | null;
    endorsements_received_weighted: number | null;
    badges_count: number | null;
  } | null;

  const displayName = profile.display_name?.trim() || profile.username;
  const tags = (facet.tags ?? []).filter(Boolean);
  const engagement = engagementLabel((facet.data?.engagement_kind as string) ?? null);
  const accepting = facet.data?.accepting_requests !== false;
  const endorsementWeight = Math.round(Number(trust?.endorsements_received_weighted ?? 0));

  // Fire-and-forget view event (server-side, every cache-miss render).
  void track({
    event: 'expert_profile_viewed',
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
  person.url = `${BASE_URL}${localisedPath(locale, `/solution-experts/${profile.username}`)}`;
  person['@id'] = person.url;
  if (tags.length) person.knowsAbout = tags;
  if (credentials.length) {
    person.hasCredential = credentials.map((c) => ({
      '@type': 'EducationalOccupationalCredential',
      name: credentialLabel(c.kind),
    }));
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(person) }}
      />

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <Link
          href="/solution-experts"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All experts
        </Link>

        {!isListed && (
          <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
            This expert profile isn&apos;t listed publicly yet — only you can see this preview.
          </p>
        )}

        <header className="mt-5 flex items-start gap-4">
          <span
            className="grid size-16 shrink-0 place-items-center rounded-full bg-emerald-50 text-lg font-semibold text-emerald-700"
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
              facetKind="expert"
              initial={facetInitial}
            />
          )}
        </header>

        {/* Trust signals */}
        <dl className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-gray-200 bg-white p-3 text-center">
            <dt className="text-xs font-medium text-gray-500">Verified badges</dt>
            <dd className="text-sevapremi-ink mt-1 text-xl font-bold">{credentials.length}</dd>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-3 text-center">
            <dt className="text-xs font-medium text-gray-500">Blueprints verified</dt>
            <dd className="text-sevapremi-ink mt-1 text-xl font-bold">
              {verifiedBlueprints.length}
            </dd>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-3 text-center">
            <dt className="text-xs font-medium text-gray-500">Endorsement weight</dt>
            <dd className="text-sevapremi-ink mt-1 text-xl font-bold">{endorsementWeight}</dd>
          </div>
        </dl>

        {(engagement || facet.data?.accepting_requests !== undefined) && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            {engagement && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-700">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {engagement}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium ${
                accepting ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
              }`}
            >
              {accepting ? 'Accepting requests' : 'Not accepting requests'}
            </span>
          </div>
        )}

        {/* Badges */}
        {credentials.length > 0 && (
          <section aria-labelledby="badges" className="mt-8">
            <h2 id="badges" className="text-sevapremi-ink text-sm font-semibold">
              Verified credentials
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2" role="list">
              {credentials.map((c, i) => (
                <li
                  key={`${c.kind}-${i}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-800"
                >
                  <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  {credentialLabel(c.kind)}
                  {c.scope ? <span className="text-emerald-600">· {c.scope}</span> : null}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Bio */}
        {facet.summary_md && (
          <section aria-labelledby="about" className="mt-8">
            <h2 id="about" className="text-sevapremi-ink text-sm font-semibold">
              About
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-600">
              {facet.summary_md}
            </p>
          </section>
        )}

        {/* Domains */}
        {tags.length > 0 && (
          <section aria-labelledby="domains" className="mt-8">
            <h2 id="domains" className="text-sevapremi-ink text-sm font-semibold">
              Domains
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

        {/* Verified blueprints */}
        <section aria-labelledby="verified" className="mt-8">
          <h2 id="verified" className="text-sevapremi-ink text-sm font-semibold">
            Blueprints verified by {displayName}
          </h2>
          {verifiedBlueprints.length === 0 ? (
            <p className="mt-2 text-sm text-gray-500">No verified blueprints yet.</p>
          ) : (
            <ul className="mt-3 space-y-2" role="list">
              {verifiedBlueprints.map((b) => (
                <li key={b.slug}>
                  <Link
                    href={`/solution-blueprints/${b.slug}` as never}
                    className="group flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm transition hover:border-[rgb(var(--brand-300))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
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
