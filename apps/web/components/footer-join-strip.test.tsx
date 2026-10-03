import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { pageLanguageFor } from '@/lib/page-language';
import { FooterJoinStripView, JOIN_MOVEMENT_COPY } from './footer-join-strip';

describe('FooterJoinStripView', () => {
  it.each(['en', 'hi', 'mr', 'gu'] as const)('renders the %s strip', (lang) => {
    const html = renderToStaticMarkup(<FooterJoinStripView lang={lang} />);
    expect(html).toContain(
      `https://wa.me/919820020753?text=${encodeURIComponent(JOIN_MOVEMENT_COPY[lang].message)}`,
    );
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toMatchSnapshot();
  });

  it.each([
    ['/smart-human', 'en'],
    ['/pledge', 'en'],
    ['/smart-manav', 'hi'],
    ['/pratigya', 'hi'],
    ['/smart-manoos', 'mr'],
    ['/pratidnya', 'mr'],
    ['/smart-manas', 'gu'],
    ['/pratigna', 'gu'],
  ] as const)('on %s the strip is in %s', (pathname, lang) => {
    const html = renderToStaticMarkup(<FooterJoinStripView lang={pageLanguageFor(pathname)} />);
    expect(html).toContain(`lang="${lang}"`);
    expect(html).toContain(JOIN_MOVEMENT_COPY[lang].lead);
  });
});
