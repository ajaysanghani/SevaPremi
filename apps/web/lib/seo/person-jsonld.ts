const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com';

export type PersonJsonLdInput = {
  username: string;
  name: string;
  tagline?: string | null;
  imageUrl?: string | null;
  locale: string;
};

export function buildPersonJsonLd(input: PersonJsonLdInput): Record<string, unknown> {
  const url = `${baseUrl}/${input.locale}/u/${input.username}`;
  const json: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': url,
    name: input.name,
    url,
    memberOf: {
      '@type': 'Organization',
      name: 'SevaPremi',
      url: baseUrl,
    },
  };
  if (input.tagline) json.description = input.tagline;
  if (input.imageUrl) json.image = input.imageUrl;
  return json;
}

export function jsonLdScript(json: Record<string, unknown>): string {
  return JSON.stringify(json).replace(/</g, '\\u003c');
}
