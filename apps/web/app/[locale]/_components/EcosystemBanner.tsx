import { getTranslations } from 'next-intl/server';
import { TrackedHomeLink } from './TrackedHomeLink';

/**
 * Pre-footer ecosystem banner (P4.7 Slice A) — the second, institution-facing
 * touchpoint for /cocreation-hub after the Solver Mandala. Deep indigo band so
 * it reads as a deliberate closing ask, not another content section.
 */
export async function EcosystemBanner({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'homeV3.ecosystemBanner' });

  return (
    <section aria-labelledby="ecosystem-banner-heading" className="bg-sevapremi-indigoDeep">
      <div className="mx-auto max-w-3xl px-4 py-14 text-center sm:px-6 sm:py-16 lg:px-8">
        <p className="text-saffron-300 text-xs font-semibold uppercase tracking-[0.14em]">
          {t('kicker')}
        </p>
        <h2
          id="ecosystem-banner-heading"
          className="font-display mx-auto mt-3 max-w-2xl text-balance text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl"
        >
          {t('title')}
          <span className="text-saffron-300">.</span>
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/75">
          {t('subtitle')}
        </p>

        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <TrackedHomeLink
            href="/cocreation-hub"
            event="home_ecosystem_banner_click"
            ctaId="see-ecosystem"
            locale={locale}
            className="inline-flex min-h-[44px] items-center rounded-full bg-white px-6 text-sm font-semibold text-[rgb(var(--accent-indigo))] hover:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {t('primaryCta')}
          </TrackedHomeLink>
          <TrackedHomeLink
            href="/cocreation-hub#apply"
            event="home_ecosystem_banner_click"
            ctaId="apply-hub"
            locale={locale}
            className="inline-flex min-h-[44px] items-center rounded-full border border-white/40 px-6 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {t('secondaryCta')}
          </TrackedHomeLink>
        </div>
      </div>
    </section>
  );
}
