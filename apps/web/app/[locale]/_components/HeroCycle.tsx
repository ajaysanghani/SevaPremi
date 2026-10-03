import { getTranslations } from 'next-intl/server';
import { buttonVariants } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';

/**
 * Hero — khadi band 1 of 2 (design-language §5.1). The two-clause brand line
 * "Co-Create Once. Replicate Anywhere." set in Fraunces `display`: clauses in
 * ink, full stops in terracotta (the single identity accent) — carries the
 * P4.1.1 archetype/classification mechanism (solve once for a kind of place,
 * adapt everywhere that kind of place recurs). One sentence-case kicker, one
 * body subline naming concrete tier extremes, two co-equal solid CTAs (the
 * Problems and Solution Blueprint funnels matter equally here, so neither
 * gets the muted §11-1 text-link treatment).
 *
 * Static by design: nothing animates after load (§7). The H1 is the LCP
 * element — no hero imagery.
 */
export async function HeroCycle({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'homeV3.heroCycle' });

  const clauses = [t('clauses.first'), t('clauses.second')];

  return (
    <section className="bg-surface-sunken" aria-labelledby="hero-cycle-heading">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <p className="text-meta text-ink-muted text-center">{t('tagline')}</p>

        <div
          className="bg-sevapremi-saffronRule mx-auto mt-4 h-1 w-16 rounded-full"
          aria-hidden="true"
        />

        <h1
          id="hero-cycle-heading"
          className="font-display text-display sm:text-display-lg text-ink mt-5 text-balance text-center font-bold tracking-tight"
        >
          {clauses.map((raw) => {
            const clause = raw.replace(/\.$/, '');
            return (
              <span key={clause} className="inline-block px-[0.08em]">
                {clause}
                <span className="text-accent-terracotta">.</span>
              </span>
            );
          })}
        </h1>

        <p className="text-body text-ink mx-auto mt-4 max-w-2xl text-center leading-relaxed">
          {t('subheadline')}
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <Link
            href={'/solution-marketplace' as never}
            className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'lg' })}
          >
            {t('primaryCta')}
          </Link>
          <Link
            href={'/problems' as never}
            className={buttonVariants({ variant: 'solid', tone: 'terracotta', size: 'lg' })}
          >
            {t('secondaryCta')}
          </Link>
        </div>
      </div>
    </section>
  );
}
