import { ArrowRight } from 'lucide-react';
import { TrackedHomeLink } from './TrackedHomeLink';
import {
  FEATURED_SOLUTION_BLUEPRINT,
  FEATURED_SOLUTION_CARDS,
  FEATURED_SOLUTION_EYEBROW,
  FEATURED_SOLUTION_PROBLEM_STATEMENT,
  FEATURED_SOLUTION_RELATED_BLUEPRINT,
} from './featured-solution-content';

/**
 * A live example of the Problem → Solution Blueprint model that `LoopStrip`
 * explains just above it (P4.23 Slice C). Fully static — no DB read, no
 * ISR/cookie dependency — so it adds no LCP cost.
 *
 * Two audience cards route the visitor to the right side of the Smart Human /
 * Kids Zero Mobile Phone split (docs/community + P4.23 plan). The under-18
 * card carries no language links: Slice D (HI/MR/GU on the kids page) is
 * deferred.
 */
export function FeaturedSolution({ locale }: { locale: string }) {
  return (
    <section
      aria-labelledby="featured-solution-heading"
      className="bg-surface border-border border-b"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="mb-6 text-center">
          <p className="text-brand-700 text-xs font-semibold uppercase tracking-[0.14em]">
            {FEATURED_SOLUTION_EYEBROW}
          </p>
          <h2
            id="featured-solution-heading"
            className="font-display text-ink mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            {FEATURED_SOLUTION_PROBLEM_STATEMENT}
          </h2>
          <TrackedHomeLink
            href={FEATURED_SOLUTION_BLUEPRINT.href}
            event="home_featured_solution_click"
            ctaId="blueprint-screen-dependency-reset"
            locale={locale}
            extra={{ section: 'featured_solution', target: 'blueprint' }}
            className="text-brand-700 hover:text-brand-900 -mx-2 mt-3 inline-flex min-h-[44px] items-center gap-1 rounded px-2 text-sm font-semibold underline-offset-4 hover:underline"
          >
            {FEATURED_SOLUTION_BLUEPRINT.label}
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </TrackedHomeLink>
        </div>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2" role="list">
          {FEATURED_SOLUTION_CARDS.map((card) => (
            <li
              key={card.key}
              className="border-border bg-surface-sunken flex h-full flex-col rounded-2xl border p-5"
            >
              <p className="text-ink-muted text-xs font-semibold uppercase tracking-[0.1em]">
                {card.eyebrow}
              </p>
              <h3 className="text-ink mt-1 text-lg font-bold tracking-tight">{card.title}</h3>
              <ul className="text-ink-muted mt-3 flex-1 space-y-1 text-sm" role="list">
                {card.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2">
                    <span
                      className="bg-brand-700 mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                      aria-hidden="true"
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>

              <TrackedHomeLink
                href={card.href}
                event="home_featured_solution_click"
                ctaId={`${card.key}-primary`}
                locale={locale}
                card={card.key}
                extra={{
                  section: 'featured_solution',
                  target: card.key === 'adult' ? 'smart_human' : 'kids_zero',
                }}
                className="bg-brand-700 hover:bg-brand-900 mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-sm font-semibold text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand-500))]"
              >
                {card.ctaLabel}
              </TrackedHomeLink>

              {card.languageLinks && card.languageLinks.length > 0 && (
                <p className="text-ink-muted mt-3 text-xs">
                  Also in:{' '}
                  {card.languageLinks.map((langLink, i) => (
                    <span key={langLink.href}>
                      {i > 0 && <span aria-hidden="true"> · </span>}
                      <TrackedHomeLink
                        href={langLink.href}
                        event="home_featured_solution_click"
                        ctaId={`${card.key}-lang-${langLink.lang}`}
                        locale={locale}
                        lang={langLink.lang}
                        extra={{
                          section: 'featured_solution',
                          target: 'smart_human',
                          lang: langLink.lang,
                        }}
                        className="hover:text-brand-700 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded px-2 font-semibold underline-offset-4 hover:underline"
                      >
                        {langLink.label}
                      </TrackedHomeLink>
                    </span>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ul>

        <div className="mt-6 text-center">
          <TrackedHomeLink
            href={FEATURED_SOLUTION_RELATED_BLUEPRINT.href}
            event="home_featured_solution_click"
            ctaId="blueprint-digital-fraud-shield"
            locale={locale}
            extra={{ section: 'featured_solution', target: 'blueprint' }}
            className="text-brand-700 hover:text-brand-900 inline-flex min-h-[44px] items-center gap-1 rounded px-2 text-sm font-semibold underline-offset-4 hover:underline"
          >
            {FEATURED_SOLUTION_RELATED_BLUEPRINT.label}
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </TrackedHomeLink>
        </div>
      </div>
    </section>
  );
}
