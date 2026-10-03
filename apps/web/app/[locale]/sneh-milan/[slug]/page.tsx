import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { CalendarDays, MapPin, Users, AlertTriangle } from 'lucide-react';
import { HelpAnchor } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { getPublicEventBySlug, getPublicEventSlugs } from '@/lib/events/get-public-events';
import { buildOg } from '@/lib/seo/og';
import { buildEventJsonLd, jsonLdScript } from '@/lib/seo/event-jsonld';
import { RsvpForm } from './RsvpForm';

export const personas = ['citizen', 'connector', 'activist', 'beneficiary'] as const;

export const revalidate = 120;

export async function generateStaticParams() {
  const slugs = await getPublicEventSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const event = await getPublicEventBySlug(slug);
  if (!event) return {};

  const og = buildOg({
    type: 'event',
    slug: event.slug,
    title: event.title,
    body: event.description ?? undefined,
    locale,
  });

  return {
    title: og.title,
    description: og.description,
    alternates: {
      canonical: `/${locale}/sneh-milan/${event.slug}`,
      languages: {
        'en-IN': `/en/sneh-milan/${event.slug}`,
      },
    },
    openGraph: {
      title: og.title,
      description: og.description,
      url: og.url,
      type: og.type,
      ...(og.images ? { images: og.images } : {}),
    },
  };
}

async function viewerHasRsvped(eventId: string): Promise<{
  signedIn: boolean;
  rsvped: boolean;
}> {
  // Cookie-bearing client — reads the caller's session. If signed in,
  // checks if they have an RSVP row. RLS makes the SELECT return their
  // own row only when present; no leak across users.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { signedIn: false, rsvped: false };

  const { data } = await supabase
    .from('event_rsvps')
    .select('event_id')
    .eq('event_id', eventId)
    .eq('user_id', user.id)
    .maybeSingle();

  return { signedIn: true, rsvped: !!data };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('events.detail');

  const event = await getPublicEventBySlug(slug);
  if (!event) notFound();

  const { signedIn, rsvped } = await viewerHasRsvped(event.id);

  const dateFmt = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' });
  const startsAtFmt = dateFmt.format(new Date(event.starts_at));
  const endsAtFmt = event.ends_at ? dateFmt.format(new Date(event.ends_at)) : null;

  const jsonLd = buildEventJsonLd({
    slug: event.slug,
    title: event.title,
    description: event.description,
    venue: event.venue,
    startsAt: event.starts_at,
    endsAt: event.ends_at,
    capacity: event.capacity,
    locality: { slug: event.locality.slug, name: event.locality.name },
    status: event.status,
    rsvpCount: event.rsvp_count,
    locale,
  });

  const isCancelled = event.status === 'cancelled';
  const isCompleted = event.status === 'completed';
  const rsvpDisabled = isCancelled || isCompleted;

  const returnTo = `/${locale}/sneh-milan/${event.slug}`;
  const signInHref = `/${locale}/login?next=${encodeURIComponent(returnTo)}`;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }}
      />

      <article className="mx-auto max-w-3xl px-6 py-10">
        {/* ── Header ── */}
        <header>
          <p className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--brand-600))]">
            <HelpAnchor slug="event">{t('eyebrow')}</HelpAnchor>
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{event.title}</h1>
          <p className="mt-3 flex items-center gap-1.5 text-sm text-[rgb(var(--muted-foreground))]">
            <MapPin size={14} aria-hidden="true" />
            <Link href={`/localities/${event.locality.slug}` as never} className="hover:underline">
              {event.locality.name}
            </Link>
          </p>
        </header>

        {/* ── Status banner ── */}
        {(isCancelled || isCompleted) && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            <AlertTriangle size={16} aria-hidden="true" className="mt-0.5" />
            <p className="font-medium">
              {isCancelled ? t('cancelledBanner') : t('completedBanner')}
            </p>
          </div>
        )}

        {/* ── When + Where ── */}
        <section className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              <CalendarDays size={14} aria-hidden="true" />
              {t('whenHeading')}
            </h2>
            <p className="mt-2 text-sm">
              <time dateTime={event.starts_at}>{startsAtFmt}</time>
              {endsAtFmt ? (
                <>
                  {' — '}
                  <time dateTime={event.ends_at ?? undefined}>{endsAtFmt}</time>
                </>
              ) : null}
            </p>
          </div>
          <div>
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              <MapPin size={14} aria-hidden="true" />
              {t('whereHeading')}
            </h2>
            <p className="mt-2 text-sm">{event.venue}</p>
          </div>
        </section>

        {/* ── Description ── */}
        {event.description && (
          <section className="mt-8">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[rgb(var(--muted-foreground))]">
              {t('aboutHeading')}
            </h2>
            <p className="mt-2 max-w-prose text-base leading-relaxed">{event.description}</p>
          </section>
        )}

        {/* ── Attendance + RSVP ── */}
        <section
          className="mt-10 rounded-xl border border-[rgb(var(--border))] bg-[rgb(var(--card))] p-5"
          aria-labelledby="attending-heading"
        >
          <h2
            id="attending-heading"
            className="flex items-center gap-1.5 text-sm font-semibold tracking-tight"
          >
            <Users size={14} aria-hidden="true" />
            {t('attendingHeading')}
          </h2>
          <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
            {event.rsvp_count === 0
              ? t('noOneYet')
              : event.capacity != null
                ? t('goingOfCapacity', { count: event.rsvp_count, capacity: event.capacity })
                : t('goingSummary', { count: event.rsvp_count })}
          </p>
          <div className="mt-4">
            {signedIn ? (
              <RsvpForm
                eventId={event.id}
                locale={locale}
                initialRsvped={rsvped}
                disabled={rsvpDisabled}
              />
            ) : (
              <Link
                href={signInHref as never}
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                {t('signInToRsvp')}
              </Link>
            )}
          </div>
        </section>
      </article>
    </>
  );
}
