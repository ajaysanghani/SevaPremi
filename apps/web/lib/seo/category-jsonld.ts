const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export type CategoryJsonLdInput = {
  slug: string;
  label: string;
  description: string | null;
  locale: string;
};

export function buildCategoryDefinedTermJsonLd(
  input: CategoryJsonLdInput,
): Record<string, unknown> {
  const url = `${baseUrl}/${input.locale}/categories/${input.slug}`;
  const setUrl = `${baseUrl}/${input.locale}/categories`;
  const json: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'CategoryCode',
    '@id': url,
    name: input.label,
    codeValue: input.slug,
    inCodeSet: setUrl,
    url,
  };
  if (input.description) json.description = input.description;
  return json;
}

export type CategoryBreadcrumbInput = {
  slug: string;
  label: string;
  locale: string;
};

export function buildCategoryBreadcrumbJsonLd(
  input: CategoryBreadcrumbInput,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Categories',
        item: `${baseUrl}/${input.locale}/problem-categories`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: input.label,
        item: `${baseUrl}/${input.locale}/categories/${input.slug}`,
      },
    ],
  };
}

export function jsonLdScript(json: Record<string, unknown>): string {
  return JSON.stringify(json).replace(/</g, '\\u003c');
}
