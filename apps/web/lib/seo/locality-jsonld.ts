const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export type LocalityJsonLdInput = {
  slug: string;
  label: string;
  description: string | null;
  layer: string;
  // Innermost → outermost. Country appended automatically.
  breadcrumb: ReadonlyArray<{ label: string; slug: string | null }>;
  locale: string;
};

export function buildLocalityPlaceJsonLd(input: LocalityJsonLdInput): Record<string, unknown> {
  const url = `${baseUrl}/${input.locale}/localities/${input.slug}`;
  const json: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Place',
    '@id': url,
    name: input.label,
    url,
    additionalProperty: {
      '@type': 'PropertyValue',
      name: 'layer',
      value: input.layer,
    },
  };
  if (input.description) json.description = input.description;
  if (input.breadcrumb.length > 0) {
    json.containedInPlace = input.breadcrumb.map((crumb) => ({
      '@type': 'Place',
      name: crumb.label,
      ...(crumb.slug ? { url: `${baseUrl}/${input.locale}/localities/${crumb.slug}` } : {}),
    }));
  }
  return json;
}

export function buildLocalityBreadcrumbJsonLd(input: LocalityJsonLdInput): Record<string, unknown> {
  // BreadcrumbList: index page → outermost ancestor → ... → this locality
  const items = [
    { name: 'Localities', url: `${baseUrl}/${input.locale}/localities` },
    ...[...input.breadcrumb].reverse().map((crumb) => ({
      name: crumb.label,
      url: crumb.slug ? `${baseUrl}/${input.locale}/localities/${crumb.slug}` : null,
    })),
    { name: input.label, url: `${baseUrl}/${input.locale}/localities/${input.slug}` },
  ];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      ...(item.url ? { item: item.url } : {}),
    })),
  };
}

export function jsonLdScript(json: Record<string, unknown>): string {
  return JSON.stringify(json).replace(/</g, '\\u003c');
}
