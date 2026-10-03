import type { MetadataRoute } from 'next';
import { TRANSLATED_LOCALES } from '@sevapremi/i18n';
import { routing } from '@/i18n/routing';
import { createPublicClient } from '@/lib/supabase/server';
import { CURATED_LOCALITY_SLUGS } from '@/lib/locality-content';
import { PAGE_LANGUAGE_GROUPS, groupPages, hreflangFor } from '@/lib/page-language';
import { STAKEHOLDER_SLUGS } from '@/app/[locale]/stakeholders/content';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export const revalidate = 3600;

const STATIC_PATHS = [
  '',
  '/explore',
  '/be-a-sevapremi',
  '/members',
  '/problems',
  '/localities',
  '/solvers',
  '/solution-marketplace',
  '/solution-marketplace/collections',
  '/solution-blueprints',
  '/solution-experts',
  '/solution-innovators',
  '/missions',
  '/action-circles',
  '/sneh-milan',
  '/stories',
  '/crisis',
  '/help',
  '/help/feature-requests',
  '/locality-digest',
  '/be-a-sevapremi-saathi',
  '/be-a-seva-mentor',
  '/kids-zero-mobile-phone',
  '/cocreation-hub',
  '/saathi',
  '/privacy',
  '/terms',
  '/problem-categories',
  '/categories',
  '/tags',
  '/charter',
  // Learn-and-Grow lives in /coming-soon/ but ships rich editorial
  // taxonomy content (10 categories × ~20 topics) — sitemapping it lets
  // organic search find the roadmap preview.
  '/coming-soon/learn-and-grow',
  // SevaYatra lives in /coming-soon/ but ships rich editorial taxonomy
  // content (8 categories × ~15 yatras) — sitemapping it lets organic
  // search find the roadmap preview.
  '/seva-yatra',
  // Sahayog Bazaar lives at its own route and ships a sample catalog
  // (4 categories × 3 products) — same SEO logic as the two above.
  '/sahayog-bazaar',
  // Samaj Vikas lives in /coming-soon/ but ships a sample programs
  // catalog (7 categories × ~3 programs) — same SEO logic.
  '/samaj-vikas',
];

// Only advertise locales that ship human-maintained translations.
// Untranslated locales are still routable for users, but keeping them out
// of the sitemap + hreflang avoids duplicate-content SEO penalties.
const indexableLocales = TRANSLATED_LOCALES.filter((l) =>
  (routing.locales as readonly string[]).includes(l),
);

function urlFor(locale: string, path: string): string {
  const prefix = locale === routing.defaultLocale ? '' : `/${locale}`;
  return `${baseUrl}${prefix}${path}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const languages = Object.fromEntries([
    ...indexableLocales.map((l) => [l, ''] as const),
    ['x-default', ''],
  ]);

  function localisedEntries(path: string, priority = 0.8): MetadataRoute.Sitemap {
    return indexableLocales.map((locale) => ({
      url: urlFor(locale, path),
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority,
      alternates: {
        languages: Object.fromEntries(
          Object.keys(languages).map((key) => [
            key,
            urlFor(key === 'x-default' ? routing.defaultLocale : key, path),
          ]),
        ),
      },
    }));
  }

  const staticEntries = STATIC_PATHS.flatMap((path) =>
    localisedEntries(path, path === '' ? 1.0 : 0.8),
  );

  // Page-language groups (P4.21) — kept out of STATIC_PATHS, which would
  // advertise a Hindi page as an `en` alternate of itself. Each page lists every
  // language of its group, English as x-default.
  const pageLanguageEntries: MetadataRoute.Sitemap = PAGE_LANGUAGE_GROUPS.flatMap((group) => {
    const languages = Object.fromEntries(
      Object.entries(hreflangFor(group)).map(([tag, path]) => [
        tag,
        urlFor(routing.defaultLocale, path),
      ]),
    );
    return groupPages(group).map(({ path }) => ({
      url: urlFor(routing.defaultLocale, path),
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
      alternates: { languages },
    }));
  });

  // Dynamic stakeholder pages
  const supabase = createPublicClient();
  const { data: stakeholders } = await supabase
    .from('stakeholders')
    .select('slug, role, updated_at')
    .eq('verified', true)
    .order('name')
    .limit(500);

  const stakeholderEntries = (stakeholders ?? []).flatMap((s) =>
    localisedEntries(`/stakeholders/${s.role}/${s.slug}`, 0.6),
  );

  // Dynamic crisis pages — open crises only (closed ones stay routable but leave sitemap)
  const { data: crises } = await supabase
    .from('crisis_events')
    .select('slug, updated_at')
    .is('closed_at', null)
    .order('declared_at', { ascending: false })
    .limit(50);

  const crisisEntries = (crises ?? []).flatMap((c) => localisedEntries(`/crisis/${c.slug}`, 0.9));

  // Dynamic event pages — upcoming public scheduled events. Past events
  // stay routable but leave the sitemap once they're no longer upcoming.
  const { data: events } = await supabase
    .from('events')
    .select('slug, updated_at')
    .eq('visibility', 'public')
    .eq('status', 'scheduled')
    .gte('starts_at', now.toISOString())
    .order('starts_at', { ascending: true })
    .limit(200);

  const eventEntries = (events ?? []).flatMap((e) =>
    localisedEntries(`/sneh-milan/${e.slug}`, 0.7),
  );

  // Dynamic tag pages — active canonical tags from tag_registry
  const { data: tags } = await supabase
    .from('tag_registry')
    .select('canonical_tag, updated_at')
    .eq('status', 'active')
    .order('usage_count', { ascending: false })
    .limit(200);

  const tagEntries = (tags ?? []).flatMap((row) =>
    localisedEntries(`/tags/${(row as { canonical_tag: string }).canonical_tag}`, 0.6),
  );

  // Dynamic blueprint detail pages — published + featured blueprints
  const { data: blueprintsData } = await supabase
    .from('content')
    .select('slug, updated_at')
    .eq('type', 'solution_blueprint')
    .eq('visibility', 'public')
    .eq('moderation_state', 'visible')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(500);

  const blueprintEntries = (blueprintsData ?? []).flatMap((b) =>
    localisedEntries(`/solution-blueprints/${(b as { slug: string }).slug}`, 0.8),
  );

  // Dynamic marketplace facet profiles — listed experts + innovators. RLS exposes
  // only status='listed' rows to anon, matching what the directories render.
  // Role facets only: a listed 'purpose' facet (ADR 018) has no directory page.
  const { data: facetData } = await supabase
    .from('profile_facets')
    .select('facet_kind, profiles!inner(username)')
    .eq('status', 'listed')
    .in('facet_kind', ['expert', 'innovator'])
    .limit(1000);

  const facetEntries = (facetData ?? []).flatMap((row) => {
    const r = row as {
      facet_kind: string;
      profiles: { username: string } | { username: string }[] | null;
    };
    const prof = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
    if (!prof?.username) return [];
    const base = r.facet_kind === 'expert' ? '/solution-experts' : '/solution-innovators';
    return localisedEntries(`${base}/${prof.username}`, 0.6);
  });

  // Dynamic collection pages — active editorial collections only.
  const { data: collectionData } = await supabase
    .from('blueprint_collections')
    .select('slug')
    .eq('status', 'active')
    .order('position', { ascending: true })
    .limit(200);

  const collectionEntries = (collectionData ?? []).flatMap((c) =>
    localisedEntries(`/solution-marketplace/collections/${(c as { slug: string }).slug}`, 0.6),
  );

  // Dynamic mission detail pages — active public missions only
  const { data: missionsData } = await supabase
    .from('missions')
    .select('slug, updated_at')
    .eq('visibility', 'public')
    .neq('status', 'draft')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(200);

  const missionEntries = (missionsData ?? []).flatMap((m) =>
    localisedEntries(`/missions/${(m as { slug: string }).slug}`, 0.7),
  );

  // Curated locality hub pages — editorial source, not DB. Long-tail
  // locality slugs join the sitemap when P2.2 widens the catalog.
  const localityEntries = CURATED_LOCALITY_SLUGS.flatMap((slug) =>
    localisedEntries(`/localities/${slug}`, 0.7),
  );

  // Category hub pages — editorial source (14 top-level slugs). Sub-categories
  // join dynamically when they receive editorial content.
  const { data: categoryRows } = await supabase
    .from('categories')
    .select('slug, updated_at')
    .order('display_order');

  const categoryEntries = (categoryRows ?? []).flatMap((row) =>
    localisedEntries(`/categories/${(row as { slug: string }).slug}`, 0.7),
  );

  // Dynamic Saathi certificate verification pages — every completed Saathi
  // gets their public verify URL indexed. Pulled from the same SECURITY
  // DEFINER function the roster uses, so anon access works without RLS
  // on saathi_applications. The /verify/saathi path lives at the root
  // (no locale prefix by design) — render a single entry per cert.
  type RosterRow = {
    completion_certificate_id: string | null;
    completion_approved_at: string | null;
    status: string;
  };
  const { data: rosterData } = await supabase.rpc('saathi_roster_view');
  const rosterRows: RosterRow[] = Array.isArray(rosterData) ? (rosterData as RosterRow[]) : [];
  const certEntries: MetadataRoute.Sitemap = rosterRows
    .filter(
      (r): r is RosterRow & { completion_certificate_id: string } =>
        r.status === 'completed' && Boolean(r.completion_certificate_id),
    )
    .map((r) => ({
      url: `${baseUrl}/verify/saathi/${r.completion_certificate_id}`,
      lastModified: r.completion_approved_at ? new Date(r.completion_approved_at) : now,
      changeFrequency: 'yearly' as const,
      priority: 0.5,
    }));

  // Stakeholder one-pagers (/stakeholders and /stakeholders/<type>) — static editorial content.
  const stakeholderOnePagerEntries = [
    '/stakeholders',
    ...STAKEHOLDER_SLUGS.map((s) => `/stakeholders/${s}`),
  ].flatMap((path) => localisedEntries(path, 0.8));

  return [
    ...staticEntries,
    ...pageLanguageEntries,
    ...stakeholderOnePagerEntries,
    ...stakeholderEntries,
    ...crisisEntries,
    ...eventEntries,
    ...tagEntries,
    ...localityEntries,
    ...categoryEntries,
    ...blueprintEntries,
    ...facetEntries,
    ...collectionEntries,
    ...missionEntries,
    ...certEntries,
  ];
}
