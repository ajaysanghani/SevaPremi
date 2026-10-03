import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { HelpAnchor } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { PageLocationBar } from '@/components/page-location-bar';
import { FilterRail } from '@/components/filter-rail';

// Same revalidate cadence the old card-hub used; nothing on this page is
// transactional, and the join queries are cheap.
export const revalidate = 1800;

// Solvers is the public directory of every kind of person/org that
// resolves civic problems on SevaPremi. Open to every persona by hard
// rule 11 — citizens browse for help, donors look for who to fund, etc.
export const personas = PERSONA_KEYS;

// ─── Category taxonomy ─────────────────────────────────────────────────
// Order is editorial (per the user's "good logical order" ask):
//   1. people first (individuals → experts → field operators)
//   2. community organisations (NGOs → RWAs → schools)
//   3. institutional (government → international aid)
//   4. capital + execution (philanthropists → startups → service providers)
//   5. amplifiers (media)
//
// `roles` lists the `stakeholders.role` values that belong in the bucket.
// Categories with `source: 'external'` aren't backed by the stakeholders
// table — they pull counts from elsewhere and link out to a dedicated
// page. Categories with `roles: []` AND no external source render an
// empty-state until the data lands (per user direction: real data only,
// empty states for missing categories).
type SolverCategory = {
  kind: string;
  label: string;
  blurb: string;
  /** Stakeholder roles that map into this bucket. */
  roles: ReadonlyArray<string>;
  /** External source — gives a count + a "Browse on /x" CTA. */
  source?: { count: number; href: string; ctaLabel: string };
  /** Tint pair for the filter pill + card chip. */
  tint: string;
};

const TINTS = {
  emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  violet: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  indigo: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
  rose: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  pink: 'bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300',
  slate: 'bg-slate-100 text-slate-800 dark:bg-slate-900/40 dark:text-slate-300',
  gray: 'bg-gray-100 text-gray-800 dark:bg-gray-900/40 dark:text-gray-300',
  teal: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
  lime: 'bg-lime-100 text-lime-800 dark:bg-lime-900/40 dark:text-lime-300',
  fuchsia: 'bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/40 dark:text-fuchsia-300',
} as const;

// Friendly per-role label for the stakeholder card chip.
const ROLE_LABELS: Record<string, string> = {
  govt_body: 'Government Body',
  ngo: 'NGO / Trust',
  rwa: 'RWA / Residents',
  individual: 'Individual',
  media: 'Media',
  corporate: 'Service Provider',
  family: 'Family',
  school: 'School / College',
  other: 'Other',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const canonical = `/${locale}/solvers`;
  const title = 'Solvers — the people resolving India’s civic problems';
  const description =
    'Browse every kind of Solver on SevaPremi — individuals, families, subject experts, local Saathis, NGOs, RWAs, schools, government, international aid, philanthropists, startups, service providers, and media.';
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: { 'en-IN': '/en/solvers' },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'website',
    },
  };
}

export default async function SolversPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ kind?: string; q?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const filters = await searchParams;
  const activeKind = filters.kind ?? '';
  const activeQ = (filters.q ?? '').trim();

  const supabase = await createClient();

  // ─── Fetch in parallel ────────────────────────────────────────────
  const [stakeholdersRes, expertsRes, saathisRes] = await Promise.all([
    supabase
      .from('stakeholders')
      .select('id, slug, name, role, jurisdiction_scope, state, district, description, verified')
      .order('name')
      .limit(200),
    supabase
      .from('authority_credentials')
      .select('id', { count: 'exact', head: true })
      .is('revoked_at', null),
    supabase
      .from('saathi_applications')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'approved'),
  ]);

  const allStakeholders = stakeholdersRes.data ?? [];
  const expertsCount = expertsRes.count ?? 0;
  const saathisCount = saathisRes.count ?? 0;

  // Build the category taxonomy AFTER counts come back so each pill
  // shows a live number.
  const CATEGORIES: SolverCategory[] = [
    {
      kind: 'individual_family',
      label: 'Individuals & Families',
      blurb:
        'Single residents and family units who report problems, verify ground-truth, and join missions on their street.',
      roles: ['individual', 'family'],
      tint: TINTS.rose,
    },
    {
      kind: 'expert',
      label: 'Subject Experts',
      blurb:
        'Doctors, lawyers, engineers, teachers, journalists — credentialed voices who validate problems in their domain.',
      roles: [],
      source: {
        count: expertsCount,
        href: '/experts',
        ctaLabel: 'Browse subject experts',
      },
      tint: TINTS.violet,
    },
    {
      kind: 'saathi',
      label: 'Local Saathis',
      blurb:
        'Field-and-app SevaPremi representatives serving 10,000-person clusters. Boots on the ground in your locality.',
      roles: [],
      source: {
        count: saathisCount,
        href: '/saathi',
        ctaLabel: 'Browse Saathis',
      },
      tint: TINTS.emerald,
    },
    {
      kind: 'ngo',
      label: 'NGOs & Trusts',
      blurb:
        'Organisations already running programmes against problems on the platform. Adopt their templates, fund their work.',
      roles: ['ngo'],
      tint: TINTS.amber,
    },
    {
      kind: 'rwa',
      label: 'RWAs & Residents',
      blurb:
        'Resident welfare associations, neighbourhood groups, and apartment-society committees acting locally.',
      roles: ['rwa'],
      tint: TINTS.blue,
    },
    {
      kind: 'school',
      label: 'Schools & Colleges',
      blurb:
        'Schools and colleges driving civic action through their students, NSS units, and community programmes.',
      roles: ['school'],
      tint: TINTS.pink,
    },
    {
      kind: 'govt',
      label: 'Government',
      blurb:
        'Panchayats, wards, municipal bodies and government departments accountable for resolving public-domain issues.',
      roles: ['govt_body'],
      tint: TINTS.indigo,
    },
    {
      kind: 'international_aid',
      label: 'International Aid',
      blurb:
        'Multilateral agencies and international NGOs funding or implementing India-focused civic programmes.',
      roles: [],
      tint: TINTS.teal,
    },
    {
      kind: 'philanthropist',
      label: 'Philanthropists',
      blurb:
        'Individual donors, family foundations and CSR heads channelling capital into verified missions.',
      roles: [],
      tint: TINTS.fuchsia,
    },
    {
      kind: 'startup',
      label: 'Startups',
      blurb:
        'Mission-aligned startups offering tech, products or services that accelerate problem resolution.',
      roles: [],
      tint: TINTS.lime,
    },
    {
      kind: 'provider',
      label: 'Service Providers',
      blurb:
        'Vetted contractors and corporates who execute work on the ground — from waste pickup to solar installs.',
      roles: ['corporate'],
      tint: TINTS.slate,
    },
    {
      kind: 'media',
      label: 'Media',
      blurb:
        'Publications, radio, TV and digital outlets amplifying solutions and surfacing under-reported problems.',
      roles: ['media'],
      tint: TINTS.gray,
    },
  ];

  // Map role → category for cheap card chip rendering.
  const roleToCategory = new Map<string, SolverCategory>();
  for (const cat of CATEGORIES) {
    for (const role of cat.roles) roleToCategory.set(role, cat);
  }

  // Compute per-category stakeholder counts (no extra query — re-uses the
  // in-memory list).
  const countByKind = new Map<string, number>();
  for (const cat of CATEGORIES) {
    if (cat.source) {
      countByKind.set(cat.kind, cat.source.count);
      continue;
    }
    if (cat.roles.length === 0) {
      countByKind.set(cat.kind, 0);
      continue;
    }
    countByKind.set(
      cat.kind,
      allStakeholders.filter((s) => cat.roles.includes(s.role as string)).length,
    );
  }
  const totalCount = allStakeholders.length + expertsCount + saathisCount;

  const activeCategory = activeKind ? CATEGORIES.find((c) => c.kind === activeKind) : null;

  // The filtered list shown in the card grid.
  const visible = allStakeholders.filter((s) => {
    if (activeCategory) {
      if (activeCategory.roles.length === 0) return false; // external/empty → handled separately
      if (!activeCategory.roles.includes(s.role as string)) return false;
    }
    if (activeQ) {
      const needle = activeQ.toLowerCase();
      if (!s.name.toLowerCase().includes(needle)) return false;
    }
    return true;
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Solvers — SevaPremi',
    numberOfItems: visible.length,
    itemListElement: visible.slice(0, 10).map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: s.name,
      url: `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com'}/${locale}/stakeholders/${s.role}/${s.slug}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-6 py-10">
        {/* ── Header ── */}
        <header className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            <HelpAnchor slug="solver">SevaLeaders</HelpAnchor>
          </h1>
          <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
            Every kind of person and organisation resolving civic problems across India. Pick a
            category to see who can help, or browse all.
          </p>
        </header>

        <PageLocationBar />

        <div className="mt-6 flex flex-col gap-6 lg:flex-row">
          <FilterRail
            basePath="/solvers"
            preserveParams={{ q: activeQ || undefined }}
            ariaLabel="Solver filters"
            heading="Filters"
            mobileSummary="Filters"
            groups={[
              {
                id: 'kind',
                label: 'Solver type',
                mode: 'single',
                queryKey: 'kind',
                options: CATEGORIES.map((cat) => ({
                  slug: cat.kind,
                  label: cat.label,
                  count: countByKind.get(cat.kind) ?? 0,
                })),
                active: activeKind || undefined,
                allLabel: 'All',
                totalCount,
              },
            ]}
          />

          <main className="min-w-0 flex-1">
            {/* ── Search ── */}
            <form method="GET">
              {activeKind && <input type="hidden" name="kind" value={activeKind} />}
              <input
                type="search"
                name="q"
                defaultValue={activeQ}
                placeholder="Search by name…"
                className="focus:border-brand-500 w-full rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--muted))] px-4 py-2.5 text-sm outline-none focus:bg-[rgb(var(--background))]"
              />
            </form>

            {/* ── Active-category context strip ── */}
            {activeCategory && (
              <div className="mt-6 rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-4">
                <h2 className="text-base font-semibold">{activeCategory.label}</h2>
                <p className="mt-1 max-w-2xl text-sm text-[rgb(var(--muted-foreground))]">
                  {activeCategory.blurb}
                </p>
                {activeCategory.source && (
                  <Link
                    href={activeCategory.source.href}
                    className="text-brand-700 dark:text-brand-300 mt-3 inline-flex items-center text-sm font-semibold hover:underline"
                  >
                    {activeCategory.source.ctaLabel} →
                  </Link>
                )}
              </div>
            )}

            {/* ── Results ── */}
            {activeCategory?.source ? (
              // External-source category — the cards live on a dedicated page,
              // so we don't render stakeholder rows here. The context strip
              // above carries the count and the link.
              <div className="mt-8 rounded-2xl border border-dashed border-[rgb(var(--border))] py-16 text-center">
                <p className="text-sm text-[rgb(var(--muted-foreground))]">
                  {activeCategory.source.count > 0
                    ? `${activeCategory.source.count} ${activeCategory.label.toLowerCase()} so far. The detail roster lives on a dedicated page.`
                    : `No verified ${activeCategory.label.toLowerCase()} yet.`}
                </p>
                <Link
                  href={activeCategory.source.href}
                  className="bg-brand-700 hover:bg-brand-800 mt-4 inline-flex rounded-full px-4 py-2 text-sm font-semibold text-white"
                >
                  {activeCategory.source.ctaLabel}
                </Link>
              </div>
            ) : activeCategory && activeCategory.roles.length === 0 ? (
              // Pure empty category — the bucket exists but no data source
              // is wired yet. Honest empty state per the user's "real data
              // only" direction.
              <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[rgb(var(--border))] py-16 text-center">
                <p className="text-base font-medium">
                  No verified {activeCategory.label.toLowerCase()} yet
                </p>
                <p className="mt-2 max-w-md text-sm text-[rgb(var(--muted-foreground))]">
                  We&rsquo;re onboarding {activeCategory.label.toLowerCase()} ahead of public
                  launch. Drop your details on the contact form if you&rsquo;d like to be among the
                  first listed.
                </p>
                <Link
                  href="/be-a-sevapremi"
                  className="bg-brand-700 hover:bg-brand-800 mt-4 inline-flex rounded-full px-4 py-2 text-sm font-semibold text-white"
                >
                  Get in touch
                </Link>
              </div>
            ) : visible.length > 0 ? (
              <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((s) => {
                  const cat = roleToCategory.get(s.role as string);
                  const chipClass = cat?.tint ?? TINTS.gray;
                  const chipLabel =
                    cat?.label ?? ROLE_LABELS[s.role as string] ?? (s.role as string);
                  return (
                    <li key={s.id}>
                      <Link
                        href={`/stakeholders/${s.role}/${s.slug}`}
                        className="group flex h-full flex-col rounded-2xl border border-[rgb(var(--border))] bg-[rgb(var(--background))] p-4 transition-shadow hover:shadow-md"
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${chipClass}`}
                          >
                            {chipLabel}
                          </span>
                          {s.verified && (
                            <span className="ml-auto rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-950/30 dark:text-green-400">
                              Verified
                            </span>
                          )}
                        </div>
                        <h3 className="group-hover:text-brand-700 dark:group-hover:text-brand-300 mt-2 text-sm font-semibold">
                          {s.name}
                        </h3>
                        {(s.district || s.state) && (
                          <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">
                            {[s.district, s.state].filter(Boolean).join(', ')}
                          </p>
                        )}
                        {s.description && (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[rgb(var(--muted-foreground))]">
                            {s.description}
                          </p>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[rgb(var(--border))] py-16 text-center">
                <p className="text-base font-medium">
                  {activeKind || activeQ
                    ? 'No SevaLeaders match these filters'
                    : 'No verified SevaLeaders yet'}
                </p>
                <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
                  {activeKind || activeQ
                    ? 'Try a different category or clear the search.'
                    : 'SevaLeaders are added by community members and verified by our team.'}
                </p>
              </div>
            )}
          </main>
        </div>

        {/* ── Bottom CTAs ── */}
        <div className="mt-10 rounded-2xl border border-dashed border-[rgb(var(--border))] p-6 text-center">
          <p className="text-sm text-[rgb(var(--muted-foreground))]">
            Want to contribute and connect as a SevaLeader?
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/join"
              className="bg-brand-700 hover:bg-brand-800 rounded-full px-4 py-2 text-sm font-semibold text-white"
            >
              Join SevaPremi
            </Link>
            <Link
              href="/be-a-sevapremi-saathi"
              className="rounded-full border border-[rgb(var(--border))] px-4 py-2 text-sm font-semibold hover:bg-[rgb(var(--muted))]"
            >
              Become a SevaPremi Saathi
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
