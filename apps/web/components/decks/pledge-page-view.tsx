import { ArrowRight, Info, MessageCircle, Users } from 'lucide-react';
import { SectionHeader, buttonVariants, chipVariants, cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import type { PledgePage } from '@/lib/decks/schema';
import { translatedPageJsonLd, pledgeSeo, shareUrl } from '@/lib/decks/meta';
import { pledgeInviteHref, pledgeTakeHref } from '@/lib/decks/pledge';
import { PROSE } from './deck-section';
import { PageViewedTracker } from './deck-analytics';
import { LanguageSwitcher } from './language-switcher';
import { TrackedCopyButton, TrackedExternalLink } from './tracked-links';
import { jsonLdHtml } from '@/components/json-ld';

const NUMBER_CHIP =
  'bg-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold';

type PledgePageViewProps = { page: PledgePage; locale: string; className?: string };

/**
 * /pledge, /pratigya, /pratidnya, /pratigna. Server Component; the view tracker and the tracked
 * WhatsApp / copy controls are the only client islands. No database in v1.
 */
export function PledgePageView({ page, locale, className }: PledgePageViewProps) {
  const track = { kind: 'pledge' as const, locale, slug: page.slug, lang: page.lang };
  const { pledge } = page;

  return (
    <article lang={page.lang} className={cn('bg-surface-sunken text-ink', className)}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdHtml(translatedPageJsonLd(pledgeSeo(page), locale)),
        }}
      />
      <PageViewedTracker {...track} />

      {/* ── Language switch first: both printed decks point at /pledge ─── */}
      <div className="border-border bg-surface border-b">
        <div className={cn(PROSE, 'py-2')}>
          <LanguageSwitcher path={page.path} copy={page.languageSwitch} />
        </div>
      </div>

      {/* ── Hero + the pledge ────────────────────────────────────────────── */}
      <section
        aria-labelledby="pledge-hero-heading"
        className="from-sevapremi-indigoDeep/10 bg-gradient-to-b to-transparent"
      >
        <div className={cn(PROSE, 'py-10 sm:py-14')}>
          <p className={cn(chipVariants({ tone: 'cta' }), 'mb-4 normal-case tracking-normal')}>
            {page.hero.eyebrow}
          </p>
          <h1
            id="pledge-hero-heading"
            className="font-display text-title-lg sm:text-display text-ink font-bold"
          >
            {page.hero.title}
          </h1>
          <p className="text-ink-muted text-body mt-3">{page.hero.lead}</p>

          <figure className="border-sevapremi-indigoDeep/15 bg-surface-raised mt-6 rounded-2xl border p-6 sm:p-8">
            <figcaption className="text-ink-muted text-meta font-semibold">
              {pledge.pledgeLabel}
            </figcaption>
            <blockquote className="font-display text-ink mt-3 text-xl font-semibold leading-snug sm:text-2xl">
              “{pledge.pledgeText}”
            </blockquote>
          </figure>

          <div className="mt-6">
            <h2 className="font-display text-heading text-ink font-bold">{page.take.title}</h2>
            <p className="text-ink-muted text-body mt-1">{page.take.lead}</p>
            <TrackedExternalLink
              track={track}
              event={{ kind: 'pledge', value: 'take_pledge' }}
              href={pledgeTakeHref(page)}
              className={cn(
                buttonVariants({ variant: 'solid', tone: 'indigo', size: 'lg' }),
                'mt-4 w-full sm:w-auto',
              )}
            >
              <MessageCircle className="text-whatsapp h-5 w-5" aria-hidden="true" />
              {page.take.label}
            </TrackedExternalLink>
            <p className="text-ink-muted text-meta mt-3 flex items-start gap-2">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {page.take.notice}
            </p>
          </div>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <section aria-labelledby="pledge-steps-heading" className="bg-surface py-10 sm:py-14">
        <div className={PROSE}>
          <SectionHeader
            tone="saffron"
            headingId="pledge-steps-heading"
            title={pledge.stepsTitle}
          />
          <ol className="space-y-3">
            {pledge.steps.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className={NUMBER_CHIP} aria-hidden="true">
                  {i + 1}
                </span>
                <p className="text-ink text-body self-center">{step}</p>
              </li>
            ))}
          </ol>
          <p className="text-ink text-body mt-5">{pledge.unitNote}</p>
        </div>
      </section>

      {/* ── Invite your nine ─────────────────────────────────────────────── */}
      <section aria-labelledby="pledge-invite-heading" className="py-10 sm:py-14">
        <div className={PROSE}>
          <SectionHeader
            tone="saffron"
            headingId="pledge-invite-heading"
            title={
              <span className="inline-flex items-center gap-2">
                <Users className="h-5 w-5" aria-hidden="true" />
                {page.invite.title}
              </span>
            }
          />
          <p className="text-ink-muted text-body">{page.invite.lead}</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <TrackedExternalLink
              track={track}
              event={{ kind: 'pledge', value: 'invite_nine' }}
              href={pledgeInviteHref(page)}
              className={buttonVariants({ variant: 'solid', tone: 'indigo', size: 'lg' })}
            >
              <MessageCircle className="text-whatsapp h-5 w-5" aria-hidden="true" />
              {page.invite.label}
            </TrackedExternalLink>
            <TrackedCopyButton
              track={track}
              text={shareUrl(page.path, 'copy')}
              label={page.invite.copyLabel}
              copiedLabel={page.invite.copiedLabel}
            />
          </div>
          {pledge.sources ? (
            <p className="text-ink-muted text-meta mt-8">{pledge.sources}</p>
          ) : null}
        </div>
      </section>

      {/* ── Back to the talk ─────────────────────────────────────────────── */}
      <section aria-label={page.deckLink.label} className="bg-surface py-8">
        <div
          className={cn(
            PROSE,
            'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between',
          )}
        >
          <p className="text-ink text-body">{page.deckLink.lead}</p>
          <Link
            href={page.deckPath}
            className={buttonVariants({ variant: 'outline', tone: 'indigo' })}
          >
            {page.deckLink.label}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </article>
  );
}
