import type { Accent } from '../content/_schema';

// Accent → token classes. `accent` is also a valid Button + SectionHeader tone,
// so those components receive it directly; these maps cover the bespoke bits
// (accent word, tinted chips, the flow-strip rail). Tokens only — all of these
// already ship in the compiled CSS (button/chip/section-header), so no new
// Tailwind utilities are introduced.

/** Accent word colour inside a heading. */
export const ACCENT_TEXT: Record<Accent, string> = {
  primary: 'text-brand-700',
  terracotta: 'text-terracotta-700',
  saffron: 'text-saffron-700',
  indigo: 'text-sevapremi-indigoDeep',
  success: 'text-success',
};

/** Soft accent-tinted surface + text — eyebrow badge, icon chips, active node. */
export const ACCENT_SOFT: Record<Accent, string> = {
  primary: 'bg-brand-50 text-brand-800',
  terracotta: 'bg-sevapremi-terracotta/10 text-terracotta-700',
  saffron: 'bg-saffron-50 text-saffron-800',
  indigo: 'bg-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep',
  success: 'bg-success/10 text-success',
};

/** Accent hairline ring. */
export const ACCENT_RING: Record<Accent, string> = {
  primary: 'ring-brand-600/30',
  terracotta: 'ring-sevapremi-terracotta/30',
  saffron: 'ring-saffron-600/30',
  indigo: 'ring-sevapremi-indigoDeep/30',
  success: 'ring-success/30',
};

/** Solid accent fill — flow-strip rail, step numerals. */
export const ACCENT_SOLID: Record<Accent, string> = {
  primary: 'bg-brand-600',
  terracotta: 'bg-sevapremi-terracotta',
  saffron: 'bg-sevapremi-saffronRule',
  indigo: 'bg-sevapremi-indigoDeep',
  success: 'bg-success',
};
