import { Noto_Sans_Devanagari } from 'next/font/google';
import { cn } from '@sevapremi/ui';

// Loaded only by the Devanagari-script pages that import this module — Hindi
// (/smart-manav, /pratigya) and Marathi (/smart-manoos, /pratidnya). Inter and
// Fraunces are latin-only, so without it Devanagari falls back to whatever the
// OS has.
const devanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari', 'latin'],
  // Two weights keep the preload set small; font-semibold resolves to 700.
  weight: ['400', '700'],
  // `optional`, not `swap`: a late swap re-shapes and re-lays out every
  // Devanagari line (measured CLS 0.08 and ~1.5s extra layout on a slow phone).
  // Android's system Devanagari face is Noto already, so the fallback matches.
  display: 'optional',
  fallback: ['Nirmala UI', 'Mangal', 'sans-serif'],
  adjustFontFallback: false,
  variable: '--font-devanagari',
});

/**
 * Root-class for a Hindi or Marathi page's <article>. `className` sets the article's own
 * font; re-pointing --font-inter and --font-fraunces makes descendants with
 * font-sans / font-display (headings, buttons) resolve to Noto too, instead of
 * falling back per glyph. Letter-spacing is reset because tracked Devanagari
 * pulls matras away from their consonants.
 */
export const DEVANAGARI_FONT = cn(
  devanagari.className,
  devanagari.variable,
  '[--font-inter:var(--font-devanagari)] [--font-fraunces:var(--font-devanagari)] [&_*]:tracking-normal',
);
