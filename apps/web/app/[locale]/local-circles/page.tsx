import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { MapPin, Users } from 'lucide-react';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { createPublicClient } from '@/lib/supabase/server';
import { Link } from '@/i18n/routing';

export const revalidate = 60;
export const personas = PERSONA_KEYS;

export const metadata: Metadata = {
  title: 'Local Circles — SevaPremi',
  description:
    'Interest and meetup circles in your locality — reading, fitness, meditation, potluck and more.',
  alternates: {
    canonical: '/en/local-circles',
    languages: { 'en-IN': '/en/local-circles' },
  },
};

type Circle = {
  id: string;
  slug: string;
  name: string;
  description_md: string | null;
  member_count: number;
  membership_fee_yearly: number;
  locality_id: string;
  localities: { name: string; slug: string } | null;
};

export default async function LocalCirclesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const supabase = createPublicClient();

  const { data: circles } = await supabase
    .from('local_circles')
    .select(
      'id, slug, name, description_md, member_count, membership_fee_yearly, locality_id, localities(name, slug)',
    )
    .eq('is_active', true)
    .order('member_count', { ascending: false });

  const rows: Circle[] = (circles ?? []).map((c) => ({
    id: c.id as string,
    slug: c.slug as string,
    name: c.name as string,
    description_md: c.description_md as string | null,
    member_count: (c.member_count as number) ?? 0,
    membership_fee_yearly: (c.membership_fee_yearly as number) ?? 365,
    locality_id: c.locality_id as string,
    localities: c.localities as unknown as { name: string; slug: string } | null,
  }));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Local Circles — SevaPremi',
    numberOfItems: rows.length,
    itemListElement: rows.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      url: `https://sevapremi.com/${locale}/local-circles/${c.slug}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <header className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-[rgb(var(--foreground))] sm:text-3xl">
            Local Circles
          </h1>
          <p className="mt-2 text-base text-[rgb(var(--muted-foreground))]">
            Interest and meetup groups in your neighbourhood — reading, fitness, meditation, potluck
            and more.
          </p>
        </header>

        {rows.length === 0 ? (
          <p className="text-[rgb(var(--muted-foreground))]">No circles yet. Check back soon.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((circle) => (
              <li key={circle.id}>
                <Link
                  href={`/local-circles/${circle.slug}` as never}
                  className="group flex h-full flex-col rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5 transition hover:border-[rgb(var(--brand-400))] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                >
                  <h2 className="text-base font-semibold text-[rgb(var(--foreground))] group-hover:text-[rgb(var(--brand-700))]">
                    {circle.name}
                  </h2>

                  {circle.description_md && (
                    <p className="mt-2 line-clamp-2 flex-1 text-sm text-[rgb(var(--muted-foreground))]">
                      {circle.description_md}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[rgb(var(--muted-foreground))]">
                    {circle.localities && (
                      <span className="flex items-center gap-1">
                        <MapPin size={12} aria-hidden="true" />
                        {circle.localities.name}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Users size={12} aria-hidden="true" />
                      {circle.member_count} members
                    </span>
                    <span className="ml-auto rounded-full bg-[rgb(var(--muted))] px-2 py-0.5 font-medium text-[rgb(var(--foreground))]">
                      ₹{circle.membership_fee_yearly}/yr
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
