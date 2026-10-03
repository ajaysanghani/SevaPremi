import { routing } from '@/i18n/routing';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.sevapremi.com';

// Default locale (en) renders at the unprefixed path; non-default locales
// (hi) carry the /xx prefix. Matches the as-needed config in i18n/routing.ts
// and the sitemap rule in apps/web/app/sitemap.ts.
function localisedPath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

export type OgEntity =
  | {
      type: 'inspiration';
      slug: string;
      title: string;
      body?: string;
      imageUrl?: string | null;
      locale: string;
    }
  | {
      type: 'problem';
      slug: string;
      title: string;
      body?: string;
      imageUrl?: string | null;
      locale: string;
    }
  | {
      type: 'stakeholder';
      slug: string;
      name: string;
      locale: string;
    }
  | {
      type: 'solution';
      slug: string;
      title: string;
      body?: string;
      imageUrl?: string | null;
      locale: string;
    }
  | {
      type: 'event';
      slug: string;
      title: string;
      body?: string;
      imageUrl?: string | null;
      locale: string;
    }
  | {
      type: 'person';
      username: string;
      name: string;
      tagline?: string | null;
      imageUrl?: string | null;
      locale: string;
    }
  | {
      type: 'page';
      title: string;
      description?: string;
      locale: string;
      path: string;
    };

export type OgMeta = {
  title: string;
  description: string;
  url: string;
  images?: { url: string; alt: string }[];
  type: 'website' | 'article';
};

export function buildOg(entity: OgEntity): OgMeta {
  switch (entity.type) {
    case 'inspiration': {
      const url = `${BASE_URL}${localisedPath(entity.locale, `/inspiration/${entity.slug}`)}`;
      return {
        title: `${entity.title} · Inspiration · SevaPremi`,
        description:
          entity.body?.slice(0, 160) ??
          'A civic inspiration on SevaPremi — a proven example from the world.',
        url,
        ...(entity.imageUrl ? { images: [{ url: entity.imageUrl, alt: entity.title }] } : {}),
        type: 'article',
      };
    }
    case 'problem': {
      const url = `${BASE_URL}${localisedPath(entity.locale, `/problems/${entity.slug}`)}`;
      return {
        title: `${entity.title} · SevaPremi`,
        description: entity.body?.slice(0, 160) ?? 'A civic problem reported on SevaPremi.',
        url,
        ...(entity.imageUrl ? { images: [{ url: entity.imageUrl, alt: entity.title }] } : {}),
        type: 'article',
      };
    }
    case 'solution': {
      const url = `${BASE_URL}${localisedPath(entity.locale, `/solution-blueprints/${entity.slug}`)}`;
      return {
        title: `${entity.title} · Solution Blueprint · SevaPremi`,
        description:
          entity.body?.slice(0, 160) ??
          'A verified Solution Blueprint on SevaPremi — reusable methodology for civic missions.',
        url,
        ...(entity.imageUrl ? { images: [{ url: entity.imageUrl, alt: entity.title }] } : {}),
        type: 'article',
      };
    }
    case 'event': {
      const url = `${BASE_URL}${localisedPath(entity.locale, `/sneh-milan/${entity.slug}`)}`;
      // Prefer an explicit imageUrl on the entity; otherwise point at the
      // dynamic OG renderer for this event. Both fall back to the branded
      // default if the route 404s.
      const ogImageUrl =
        entity.imageUrl ?? `${BASE_URL}/api/og/milan-event/${entity.slug}?locale=${entity.locale}`;
      return {
        title: `${entity.title} · Sneh Milan · SevaPremi`,
        description:
          entity.body?.slice(0, 160) ??
          'A Sneh Milan on SevaPremi — neighbours gathering around a shared cause or interest.',
        url,
        images: [{ url: ogImageUrl, alt: entity.title }],
        type: 'article',
      };
    }
    case 'person': {
      const url = `${BASE_URL}${localisedPath(entity.locale, `/u/${entity.username}`)}`;
      return {
        title: `${entity.name} · SevaSaathi · SevaPremi`,
        description:
          entity.tagline ??
          `${entity.name} is a SevaSaathi on SevaPremi — a civic contributor helping resolve local problems.`,
        url,
        ...(entity.imageUrl ? { images: [{ url: entity.imageUrl, alt: entity.name }] } : {}),
        type: 'website',
      };
    }
    case 'stakeholder': {
      const url = `${BASE_URL}${localisedPath(entity.locale, `/stakeholders/${entity.slug}`)}`;
      return {
        title: `${entity.name} · Stakeholder · SevaPremi`,
        description: `${entity.name} is a stakeholder on SevaPremi.`,
        url,
        type: 'website',
      };
    }
    case 'page': {
      const url = `${BASE_URL}${localisedPath(entity.locale, entity.path)}`;
      return {
        title: `${entity.title} · SevaPremi`,
        description:
          entity.description ?? "SevaPremi — India's hyperlocal problem-solving platform.",
        url,
        type: 'website',
      };
    }
  }
}
