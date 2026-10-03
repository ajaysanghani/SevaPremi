const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export type TagJsonLdInput = {
  slug: string;
  label: string;
  description: string | null;
  category: string | null;
  locale: string;
};

export function buildTagDefinedTermJsonLd(input: TagJsonLdInput): Record<string, unknown> {
  const url = `${baseUrl}/${input.locale}/tags/${input.slug}`;
  const setUrl = `${baseUrl}/${input.locale}/tags`;
  const json: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'DefinedTerm',
    '@id': url,
    name: input.label,
    termCode: input.slug,
    inDefinedTermSet: setUrl,
    url,
  };
  if (input.description) json.description = input.description;
  if (input.category) {
    json.additionalProperty = {
      '@type': 'PropertyValue',
      name: 'category',
      value: input.category,
    };
  }
  return json;
}

export type TagSetEntry = {
  slug: string;
  label: string;
};

export function buildTagDefinedTermSetJsonLd(
  locale: string,
  entries: readonly TagSetEntry[],
): Record<string, unknown> {
  const setUrl = `${baseUrl}/${locale}/tags`;
  return {
    '@context': 'https://schema.org',
    '@type': 'DefinedTermSet',
    '@id': setUrl,
    name: 'SevaPremi civic problem tags',
    description:
      'A controlled vocabulary of civic-problem tags used across SevaPremi to organise problems, ideas, missions, and stories in India.',
    url: setUrl,
    hasDefinedTerm: entries.map((e) => ({
      '@type': 'DefinedTerm',
      '@id': `${baseUrl}/${locale}/tags/${e.slug}`,
      termCode: e.slug,
      name: e.label,
      url: `${baseUrl}/${locale}/tags/${e.slug}`,
    })),
  };
}

export function jsonLdScript(json: Record<string, unknown>): string {
  return JSON.stringify(json).replace(/</g, '\\u003c');
}
