import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';

/** rgb(var(--token) / <alpha-value>) — lets semantic tokens take opacity. */
function token(name: string) {
  return `rgb(var(${name}) / <alpha-value>)`;
}

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  // 'class' strategy: dark: utilities only fire when the .dark class is on
  // <html>. ThemeProvider never sets .dark (light-only pilot), so dark:
  // variants are inert and OS dark mode cannot break layouts.
  darkMode: ['class'],
  theme: {
    extend: {
      fontSize: {
        // ── Named type-scale tokens (§10) ─────────────────────────────
        // Mobile base → apply sm:text-*-lg at usage for desktop step-up.
        display: ['2.25rem', { lineHeight: '2.5rem' }], // 36/40
        'display-lg': ['3rem', { lineHeight: '3.25rem' }], // 48/52
        title: ['1.5rem', { lineHeight: '1.875rem' }], // 24/30
        'title-lg': ['1.875rem', { lineHeight: '2.25rem' }], // 30/36
        heading: ['1.25rem', { lineHeight: '1.625rem' }], // 20/26
        'heading-lg': ['1.5rem', { lineHeight: '1.875rem' }], // 24/30
        subhead: ['1rem', { lineHeight: '1.5rem' }], // 16/24
        body: ['1rem', { lineHeight: '1.625rem' }], // 16/26
        meta: ['0.875rem', { lineHeight: '1.25rem' }], // 14/20
      },
      colors: {
        // ── Semantic tokens (single source of truth) ──────────────────
        surface: {
          DEFAULT: token('--surface'),
          raised: token('--surface-raised'),
          sunken: token('--surface-sunken'),
        },
        ink: {
          DEFAULT: token('--ink'),
          muted: token('--ink-muted'),
        },
        primary: {
          DEFAULT: token('--primary'),
          foreground: token('--primary-foreground'),
        },
        // Accent + outcome tokens — read existing CSS vars, no new hex.
        accent: {
          terracotta: token('--accent-terracotta'),
          saffron: token('--accent-saffron'),
          indigo: token('--accent-indigo'),
        },
        success: token('--accent-success'),
        border: token('--border'),
        ring: token('--ring'),
        danger: token('--danger'),
        whatsapp: {
          DEFAULT: token('--brand-whatsapp'),
          hover: token('--brand-whatsapp-hover'),
        },

        // ── Palette ramps (fine-grained shading) ──────────────────────
        sevapremi: {
          khadi: '#FAF6EE',
          indigoDeep: '#1E2A5E',
          terracotta: '#C45A3A',
          ink: '#14181F',
          saffronRule: '#E37633',
          sageQuiet: '#7C8A6C',
        },
        // Terracotta dark steps — replace the old inline #9a3f27 / #7e3420.
        terracotta: {
          DEFAULT: '#C45A3A',
          700: '#9A3F27',
          800: '#7E3420',
        },
        // Indigo dark step — replaces inline #16224d / #16214a (unified).
        indigo: {
          deep: '#1E2A5E',
          800: '#16224D',
        },
        brand: {
          50: '#f0f9f8',
          100: '#dbeeec',
          200: '#b7ddd9',
          300: '#87c3bd',
          400: '#52a49c',
          500: '#2f8880',
          600: '#1f6e68',
          700: '#176865',
          800: '#155653',
          900: '#114845',
          950: '#0a2b2a',
        },
        saffron: {
          50: '#fef8ed',
          100: '#fcecc9',
          200: '#f7d690',
          300: '#f1ba57',
          400: '#eba436',
          500: '#e0962a',
          600: '#c47a1f',
          700: '#a2601d',
          800: '#844c1f',
          900: '#6d401e',
          950: '#3f2009',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-fraunces)', 'ui-serif', 'Georgia', 'Cambria', 'serif'],
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
