import { Noto_Sans_Gujarati } from 'next/font/google';
import { cn } from '@sevapremi/ui';

// Loaded only by the Gujarati pages that import this module (/smart-manas,
// /pratigna). Same choices as devanagari-font.ts: two weights, `optional`
// display so a late swap never re-lays out the page.
const gujarati = Noto_Sans_Gujarati({
  subsets: ['gujarati', 'latin'],
  weight: ['400', '700'],
  display: 'optional',
  fallback: ['Nirmala UI', 'Shruti', 'sans-serif'],
  adjustFontFallback: false,
  variable: '--font-gujarati',
});

/**
 * Root-class for a Gujarati page's <article>. Re-points --font-inter and
 * --font-fraunces so font-sans / font-display descendants resolve to Noto too;
 * letter-spacing is reset because tracking pulls matras off their consonants.
 */
export const GUJARATI_FONT = cn(
  gujarati.className,
  gujarati.variable,
  '[--font-inter:var(--font-gujarati)] [--font-fraunces:var(--font-gujarati)] [&_*]:tracking-normal',
);
