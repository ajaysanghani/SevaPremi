import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { Link } from '@/i18n/routing';
import { createPublicClient } from '@/lib/supabase/server';
import { DetailLoginNudgeClient } from '../../../_components/DetailLoginNudgeClient';

// Stakeholder detail pages serve every persona — citizens see who's
// accountable, volunteers see who to contact, donors see who to fund,
// experts see who validates, etc. (CLAUDE.md hard rule 11.)
export const personas = PERSONA_KEYS;

export const revalidate = 3600;

export async function generateStaticParams() {
  // Stakeholder pages resolve at request time (ISR); pre-rendering up to 500 at build was the
  // single biggest build-time cost. Same pattern as tags/[slug] and localities/[slug].
  return [];
}

const ROLE_LABELS: Record<string, string> = {
  govt_body: 'Government Body',
  ngo: 'NGO / Trust',
  rwa: 'RWA / Residents',
  individual: 'Individual',
  media: 'Media',
  corporate: 'Corporate',
  family: 'Family',
  school: 'School / College',
  other: 'Other',
};

const ROLE_COLORS: Record<string, string> = {
  govt_body: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
  ngo: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  rwa: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  individual: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  media: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  corporate: 'bg-slate-100 text-slate-800 dark:bg-slate-900/40 dark:text-slate-300',
  family: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
  school: 'bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300',
  other: 'bg-gray-100 text-gray-800 dark:bg-gray-900/40 dark:text-gray-300',
};

const SCOPE_LABELS: Record<string, string> = {
  household: 'Household',
  street: 'Street',
  locality: 'Locality',
  pincode: 'Pincode',
  ward: 'Ward',
  ward_or_panchayat: 'Ward / Panchayat',
  block: 'Block',
  city: 'City',
  district: 'District',
  state: 'State',
  national: 'National',
  multi_state: 'Multi-state',
  international: 'International',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('stakeholders')
    .select('name, role, description, state, district')
    .eq('slug', slug)
    .single();

  if (!data) return { title: 'Stakeholder not found' };

  const canonical = `/${locale}/stakeholders/${data.role}/${slug}`;
  const location = [data.district, data.state].filter(Boolean).join(', ');
  const desc =
    data.description ?? `${ROLE_LABELS[data.role] ?? data.role}${location ? ` · ${location}` : ''}`;

  return {
    title: data.name,
    description: desc,
    alternates: {
      canonical,
      languages: {
        'en-IN': `/en/stakeholders/${data.role}/${slug}`,
      },
    },
    openGraph: { title: data.name, description: desc, url: canonical, type: 'article' },
  };
}

export default async function StakeholderDetailPage({
  params,
}: {
  params: Promise<{ locale: string; kind: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const supabase = createPublicClient();

  const { data: stakeholder } = await supabase
    .from('stakeholders')
    .select(
      'id, slug, name, role, jurisdiction_scope, state, district, pincode, contact_email, contact_phone, website, description, verified, verified_at',
    )
    .eq('slug', slug)
    .single();

  if (!stakeholder) notFound();

  // Linked problems (public + visible only — RLS handles it)
  const { data: problemLinks } = await supabase
    .from('problem_stakeholders')
    .select(
      `
      relevance,
      posts ( id, slug, post_i18n ( locale, title ), problem_details ( status ) )
    `,
    )
    .eq('stakeholder_id', stakeholder.id)
    .limit(20);

  const problems = (problemLinks ?? [])
    .map((l: any) => {
      const post = Array.isArray(l.posts) ? l.posts[0] : l.posts;
      const allI18n: any[] = Array.isArray(post?.post_i18n)
        ? post.post_i18n
        : post?.post_i18n
          ? [post.post_i18n]
          : [];
      const i18n =
        allI18n.find((x) => x.locale === locale) ??
        allI18n.find((x) => x.locale === 'en') ??
        allI18n[0];
      const pd = Array.isArray(post?.problem_details)
        ? post.problem_details[0]
        : post?.problem_details;
      return {
        id: post?.id ?? '',
        slug: post?.slug ?? '',
        title: i18n?.title ?? '',
        status: pd?.status ?? 'reported',
        relevance: l.relevance as string,
      };
    })
    .filter((p) => p.slug);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: stakeholder.name,
    url: stakeholder.website ?? undefined,
    description: stakeholder.description ?? undefined,
    email: stakeholder.contact_email ?? undefined,
    telephone: stakeholder.contact_phone ?? undefined,
    address:
      stakeholder.district || stakeholder.state
        ? {
            '@type': 'PostalAddress',
            addressRegion: stakeholder.state ?? undefined,
            addressLocality: stakeholder.district ?? undefined,
            postalCode: stakeholder.pincode ?? undefined,
            addressCountry: 'IN',
          }
        : undefined,
  };

  const location = [stakeholder.district, stakeholder.state].filter(Boolean).join(', ');

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-3xl px-6 py-10 pb-24">
        <Link
          href="/solvers"
          className="inline-flex items-center gap-1.5 text-sm text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]"
        >
          ← All Solvers
        </Link>

        <div className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${ROLE_COLORS[stakeholder.role] ?? ROLE_COLORS.other}`}
            >
              {ROLE_LABELS[stakeholder.role] ?? stakeholder.role}
            </span>
            {stakeholder.verified && (
              <span className="inline-flex rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700 dark:bg-green-950/30 dark:text-green-400">
                Verified
              </span>
            )}
            <span className="inline-flex rounded-full border border-[rgb(var(--border))] px-3 py-1 text-xs text-[rgb(var(--muted-foreground))]">
              {SCOPE_LABELS[stakeholder.jurisdiction_scope] ?? stakeholder.jurisdiction_scope} scope
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">{stakeholder.name}</h1>

          {location && (
            <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">{location}</p>
          )}

          {stakeholder.description && (
            <p className="mt-4 text-sm leading-relaxed">{stakeholder.description}</p>
          )}

          {/* Contact info */}
          {(stakeholder.contact_email || stakeholder.contact_phone || stakeholder.website) && (
            <div className="mt-6 flex flex-wrap gap-4 text-sm">
              {stakeholder.contact_email && (
                <a
                  href={`mailto:${stakeholder.contact_email}`}
                  className="text-brand-600 hover:underline"
                >
                  {stakeholder.contact_email}
                </a>
              )}
              {stakeholder.contact_phone && (
                <a
                  href={`tel:${stakeholder.contact_phone}`}
                  className="text-[rgb(var(--muted-foreground))]"
                >
                  {stakeholder.contact_phone}
                </a>
              )}
              {stakeholder.website && (
                <a
                  href={stakeholder.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-600 hover:underline"
                >
                  {stakeholder.website.replace(/^https?:\/\//, '')}
                </a>
              )}
            </div>
          )}
        </div>

        {/* Linked problems */}
        <section className="mt-10">
          <h2 className="text-base font-semibold">
            Linked problems{problems.length > 0 ? ` (${problems.length})` : ''}
          </h2>
          {problems.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {problems.map((p) => (
                <li key={`${p.id}-${p.relevance}`}>
                  <Link
                    href={`/problems/${p.slug}`}
                    className="flex items-center gap-3 rounded-xl border border-[rgb(var(--border))] px-4 py-3 text-sm hover:bg-[rgb(var(--muted))]"
                  >
                    <span className="min-w-0 flex-1 font-medium">{p.title}</span>
                    <span className="shrink-0 rounded-full bg-[rgb(var(--muted))] px-2 py-0.5 text-xs capitalize text-[rgb(var(--muted-foreground))]">
                      {p.relevance}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[rgb(var(--muted-foreground))]">
              No problems linked yet.
            </p>
          )}
        </section>
      </div>
      <DetailLoginNudgeClient
        entityType="solver"
        entityId={stakeholder.id}
        returnTo={`/${locale}/stakeholders/${stakeholder.role}/${stakeholder.slug}`}
        locale={locale}
      />
    </>
  );
}
