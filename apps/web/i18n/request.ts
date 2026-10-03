import { getRequestConfig } from 'next-intl/server';
import { loadMessages } from '@sevapremi/i18n';
import { routing, type Locale } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale =
    requested && routing.locales.includes(requested as Locale)
      ? (requested as Locale)
      : routing.defaultLocale;

  return {
    locale,
    messages: await loadMessages(locale),
  };
});
