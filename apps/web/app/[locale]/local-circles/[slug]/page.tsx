import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { ArrowLeft, CheckCircle2, LogIn, MapPin, Users } from 'lucide-react';
import { PERSONA_KEYS } from '@sevapremi/validators';
import { createClient, createPublicClient } from '@/lib/supabase/server';
import { Link } from '@/i18n/routing';
import { joinLocalCircle } from './actions';

export const dynamic = 'force-dynamic';
export const personas = PERSONA_KEYS;

type PageParams = { locale: string; slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const supabase = createPublicClient();
  const { data } = await supabase
    .from('local_circles')
    .select('name, description_md')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (!data) return { title: 'Local Circle | SevaPremi' };

  const canonical = `/${locale}/local-circles/${slug}`;
  return {
    title: `${data.name} | Local Circle | SevaPremi`,
    description: (data.description_md as string | null)?.slice(0, 160) ?? undefined,
    alternates: { canonical, languages: { 'en-IN': `/en/local-circles/${slug}` } },
    openGraph: { title: data.name as string, url: canonical, type: 'website' },
  };
}

export default async function LocalCircleDetailPage({ params }: { params: Promise<PageParams> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const publicSupabase = createPublicClient();
  const authSupabase = await createClient();

  const {
    data: { user },
  } = await authSupabase.auth.getUser();

  // Circle data
  const { data: circle } = await publicSupabase
    .from('local_circles')
    .select(
      'id, slug, name, description_md, member_count, membership_fee_yearly, localities(name, slug)',
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (!circle) notFound();

  // Live member count
  const { count: liveCount } = await publicSupabase
    .from('local_circle_members')
    .select('*', { count: 'exact', head: true })
    .eq('circle_id', circle.id)
    .is('left_at', null);

  // Membership check
  let isMember = false;
  if (user) {
    const currentYear = new Date().getFullYear();
    const { data: mem } = await authSupabase
      .from('local_circle_members')
      .select('profile_id')
      .eq('circle_id', circle.id)
      .eq('profile_id', user.id)
      .eq('membership_year', currentYear)
      .maybeSingle();
    isMember = !!mem;
  }

  const locality = circle.localities as unknown as { name: string; slug: string } | null;
  const memberCount = liveCount ?? (circle.member_count as number);
  const fee = circle.membership_fee_yearly as number;

  async function handleJoin() {
    'use server';
    await joinLocalCircle(circle!.id as string, circle!.slug as string);
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: circle.name,
    description: circle.description_md ?? undefined,
    url: `https://sevapremi.com/${locale}/local-circles/${slug}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-2xl px-6 py-10">
        <Link
          href="/local-circles"
          className="inline-flex items-center gap-1.5 text-sm text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Local Circles
        </Link>

        <header className="mt-4">
          {locality && (
            <p className="flex items-center gap-1 text-xs text-[rgb(var(--muted-foreground))]">
              <MapPin size={12} aria-hidden="true" />
              {locality.name}
            </p>
          )}
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            {circle.name as string}
          </h1>
          {circle.description_md && (
            <p className="mt-3 max-w-prose text-base text-[rgb(var(--muted-foreground))]">
              {circle.description_md as string}
            </p>
          )}
        </header>

        <div className="mt-8 space-y-4">
          {/* Members + fee */}
          <section
            aria-label="Membership"
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
          >
            <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <div className="flex items-center gap-1.5">
                <Users size={14} aria-hidden="true" className="text-[rgb(var(--brand-600))]" />
                <dt className="sr-only">Members</dt>
                <dd>
                  <strong>{memberCount}</strong> members
                </dd>
              </div>
              <div className="flex items-center gap-1.5">
                <dt className="text-[rgb(var(--muted-foreground))]">Annual fee</dt>
                <dd className="font-semibold">₹{fee}</dd>
              </div>
            </dl>

            <div className="mt-5 border-t border-[rgb(var(--border))] pt-4">
              {isMember ? (
                <p className="flex items-center gap-2 text-sm font-medium text-emerald-700">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  You&apos;re a member this year
                </p>
              ) : user ? (
                <form action={handleJoin}>
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[rgb(var(--brand-600))] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[rgb(var(--brand-700))] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand-500))]"
                  >
                    <Users size={15} aria-hidden="true" />
                    Join this circle
                  </button>
                  <p className="mt-2 text-xs text-[rgb(var(--muted-foreground))]">
                    Free to join. Annual membership is ₹{fee} — collected at meetings.
                  </p>
                </form>
              ) : (
                <Link
                  href={`/login?next=/${locale}/local-circles/${slug}` as never}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[rgb(var(--border))] px-4 py-2.5 text-sm font-medium hover:bg-[rgb(var(--muted))]"
                >
                  <LogIn size={15} aria-hidden="true" />
                  Sign in to join
                </Link>
              )}
            </div>
          </section>

          {/* Meetups placeholder */}
          <section
            aria-label="Upcoming meetups"
            className="rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              Upcoming meetups
            </p>
            <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
              Meetup scheduling is coming soon. Join the circle to get notified.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
