import 'server-only';
import { getTranslations } from 'next-intl/server';
import type { SiteConfig } from '@sasarjan/web-core';
import { site } from '@/site.config';

/** The shared site config with its interface labels taken from the `ecosystem` message catalog. */
export async function getEcosystemSite(locale: string): Promise<SiteConfig> {
  const t = await getTranslations({ locale, namespace: 'ecosystem' });
  const config: SiteConfig = site;
  return {
    ...config,
    labels: {
      ...config.labels,
      ecosystemHeading: t('heading'),
      ecosystemNav: t('nav'),
      directoryHeading: t('directoryHeading'),
      aboutEcosystem: t('about'),
      currentSite: t('current'),
      opensInNewTab: t('opensInNewTab'),
      exploreWebsite: t('exploreWebsite'),
      exploreInitiatives: t('exploreInitiatives'),
      focusAreas: t('focusAreas'),
      // `{count}` is filled in by the package, not by next-intl.
      moreFocusAreas: t.raw('moreFocusAreas') as string,
      frameworkBadge: t('frameworkBadge'),
      onThisPage: t('onThisPage'),
      dimensionTags: t('dimensionTags'),
      contributingInitiatives: t('contributingInitiatives'),
      noDedicatedInitiative: t('noDedicatedInitiative'),
      pathwayInitiatives: t('pathwayInitiatives'),
    },
  };
}
