import Image from 'next/image';
import { ArrowRight, MessageCircle, UserRound } from 'lucide-react';
import { SectionHeader, buttonVariants, chipVariants, cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { deckSection, sectionId, type DeckPage } from '@/lib/decks/schema';
import { deckSeo, translatedPageJsonLd, shareUrl } from '@/lib/decks/meta';
import { DeckSectionView, SHELL, TEXT_LINK } from './deck-section';
import { LanguageSwitcher } from './language-switcher';
import { PageViewedTracker } from './deck-analytics';
import { TrackedCopyButton, TrackedExternalLink } from './tracked-links';
import { jsonLdHtml } from '@/components/json-ld';

type DeckPageViewProps = {
  deck: DeckPage;
  locale: string;
  /** Extra classes for the root <article> — non-Latin pages pass their script's font here. */
  className?: string;
};

/**
 * The shared body of the Pocket Superpower pages (/smart-human, /smart-manav,
 * /smart-manoos, /smart-manas):
 * every slide as real text. Server Component; the only client islands are the
 * view tracker and the two share controls. All copy comes from the route's
 * content.ts.
 */
export function DeckPageView({ deck, locale, className }: DeckPageViewProps) {
  const title = deckSection(deck, 'title');
  const [, firstSlide] = deck.sections;
  const track = { kind: 'deck' as const, locale, slug: deck.slug, lang: deck.lang };
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${deck.share.whatsappText} ${shareUrl(deck.path, 'whatsapp')}`,
  )}`;
  const body = deck.sections.filter((s) => s.kind !== 'title');
  const beforeShare = body.filter((s) => s.kind !== 'references');
  const references = body.filter((s) => s.kind === 'references');

  return (
    <article lang={deck.lang} className={cn('bg-surface-sunken text-ink', className)}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdHtml(translatedPageJsonLd(deckSeo(deck), locale)),
        }}
      />
      <PageViewedTracker {...track} />

      {/* ── Hero (slide 1) ───────────────────────────────────────────────── */}
      <section
        id={sectionId(title.n)}
        aria-labelledby="deck-hero-heading"
        className="from-sevapremi-indigoDeep/10 bg-gradient-to-b to-transparent"
      >
        <div className={cn(SHELL, 'py-10 sm:py-16')}>
          <p className={cn(chipVariants({ tone: 'cta' }), 'mb-4 normal-case tracking-normal')}>
            {deck.hero.eyebrow(deck.sections.filter((s) => !s.extension).length)}
          </p>
          <h1
            id="deck-hero-heading"
            className="font-display text-title-lg sm:text-display-lg text-ink font-bold"
          >
            {title.title}
          </h1>
          <p className="font-display text-heading sm:text-title text-ink mt-3 max-w-2xl">
            {title.question}
          </p>
          <p className="text-ink-muted text-body mt-3 max-w-2xl">{title.audience}</p>
          <p className="text-ink-muted text-meta mt-2">{title.tagline}</p>
          {deck.hero.translationNote ? (
            <p className="text-ink-muted text-meta mt-2 max-w-2xl">{deck.hero.translationNote}</p>
          ) : null}
          {deck.ageNotice ? (
            <div
              role="note"
              className="border-sevapremi-saffronRule bg-surface-raised text-ink mt-5 flex max-w-2xl flex-col gap-1 rounded-r-xl border-l-4 px-4 py-3 sm:flex-row sm:items-center sm:gap-3"
            >
              <p className="text-body flex items-center gap-2 font-semibold">
                <UserRound className="h-5 w-5 shrink-0" aria-hidden="true" />
                {deck.ageNotice.text}
              </p>
              <Link href={deck.ageNotice.href} className={TEXT_LINK}>
                {deck.ageNotice.linkLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            {firstSlide ? (
              <a
                href={`#${sectionId(firstSlide.n)}`}
                className={buttonVariants({ variant: 'solid', tone: 'indigo', size: 'lg' })}
              >
                {deck.hero.startLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}
          </div>
          <LanguageSwitcher path={deck.path} copy={deck.languageSwitch} className="mt-5" />
        </div>
      </section>

      {/* ── Sticky table of contents ─────────────────────────────────────── */}
      <nav
        aria-label={deck.toc.label}
        className="bg-surface-sunken border-border sticky top-[var(--header-h)] z-20 border-y"
      >
        <ol className={cn(SHELL, 'flex gap-2 overflow-x-auto py-2')}>
          {deck.toc.chapters.map((chapter) => (
            <li key={chapter.from} className="shrink-0">
              <a
                href={`#${sectionId(chapter.from)}`}
                className={cn(
                  chipVariants({ tone: 'label' }),
                  'bg-surface-raised ring-border hover:bg-sevapremi-indigoDeep/5 focus-visible:outline-ring min-h-[44px] whitespace-nowrap px-4 text-sm ring-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
                )}
              >
                {chapter.label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {beforeShare.map((section, i) => (
        <DeckSectionView key={section.n} deck={deck} section={section} tinted={i % 2 === 0} />
      ))}

      {/* ── Share ────────────────────────────────────────────────────────── */}
      <section aria-labelledby="deck-share-heading" className="bg-surface py-10 sm:py-14">
        <div className={cn(SHELL, 'grid gap-8 md:grid-cols-[1fr_auto] md:items-start')}>
          <div>
            <SectionHeader tone="saffron" headingId="deck-share-heading" title={deck.share.title} />
            <p className="text-ink-muted text-body">{deck.share.lead}</p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <TrackedExternalLink
                track={track}
                event={{ kind: 'deck', value: 'whatsapp' }}
                href={whatsappHref}
                className={buttonVariants({ variant: 'solid', tone: 'indigo', size: 'lg' })}
              >
                <MessageCircle className="text-whatsapp h-5 w-5" aria-hidden="true" />
                {deck.share.whatsappLabel}
              </TrackedExternalLink>
              <TrackedCopyButton
                track={track}
                text={shareUrl(deck.path, 'copy')}
                label={deck.share.copyLabel}
                copiedLabel={deck.share.copiedLabel}
              />
            </div>
          </div>
          <figure className="bg-surface-raised ring-border flex flex-col items-center rounded-2xl p-5 text-center ring-1 sm:p-6">
            <figcaption className="font-display text-heading text-ink font-bold">
              {deck.share.qrTitle}
            </figcaption>
            <p className="text-ink-muted text-meta mt-1 max-w-xs">{deck.share.qrLead}</p>
            <Image
              src={`${deck.assetBase}/qr.png`}
              alt={deck.share.qrAlt}
              width={320}
              height={320}
              unoptimized
              className="mt-4 aspect-square h-auto w-72 max-w-full sm:w-80"
            />
          </figure>
        </div>
      </section>

      {references.map((section, i) => (
        <DeckSectionView
          key={section.n}
          deck={deck}
          section={section}
          tinted={i % 2 === 1}
          referencesLang={deck.lang === 'en' ? undefined : 'en'}
        />
      ))}
    </article>
  );
}
