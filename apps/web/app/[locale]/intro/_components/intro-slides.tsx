/**
 * IntroSlides — the slide bodies for the public, first-time-visitor tour.
 *
 * ⚠️  To change WORDING, edit ../intro.content.ts — not this file. This file
 * owns layout, icons, colours and links; the copy all comes from there.
 *
 * The slide set is auth-aware (see getIntroSlides):
 *   - guests see 5 public slides + a register GATE,
 *   - signed-in members see the full tour (nav walkthrough → roles → trust →
 *     three closings: register, collaborate, share).
 *
 * Each top-nav destination gets its own slide; hrefs are pulled from the nav
 * registry so routes never drift. Strings are English-only (i18n postponed).
 */
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Flame,
  Mail,
  ShieldAlert,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { buttonVariants, Chip, ShareBar, cn } from '@sevapremi/ui';
import { Link } from '@/i18n/routing';
import { NAV_TOP_BAR } from '@/lib/nav/registry';
import {
  CONTACT_EMAIL,
  WHATSAPP_COMMUNITY_URL,
  WHATSAPP_CONTACT_DISPLAY,
  WHATSAPP_CONTACT_URL,
} from '@/lib/constants';
import { introContent as C } from '../intro.content';

export type SlideTone = 'light' | 'sand' | 'dark';

export type SlideDef = {
  key: string;
  tone: SlideTone;
  label: string;
  render: () => ReactNode;
};

type TitleParts = { pre: string; accent: string; post: string };

// ---------- shell ------------------------------------------------------------

const TONE_BG: Record<SlideTone, string> = {
  light: 'bg-surface text-ink',
  sand: 'bg-surface-sunken text-ink',
  dark: 'bg-brand-900 text-white',
};

// Soft radial glow per tone — atmosphere without weight (pure CSS gradient).
const TONE_GLOW: Record<SlideTone, string> = {
  light: 'bg-[radial-gradient(55%_45%_at_100%_0%,rgba(23,104,101,0.07),transparent_70%)]',
  sand: 'bg-[radial-gradient(55%_45%_at_0%_100%,rgba(224,150,42,0.12),transparent_70%)]',
  dark: 'bg-[radial-gradient(60%_50%_at_85%_0%,rgba(224,150,42,0.20),transparent_70%)]',
};

export function Slide({
  index,
  total,
  tone,
  label,
  active,
  children,
}: {
  index: number;
  total: number;
  tone: SlideTone;
  label: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <section
      data-slide
      data-dark={tone === 'dark' ? '1' : '0'}
      data-screen-label={`${String(index).padStart(2, '0')}/${total} ${label}`}
      className={cn(
        'relative flex h-[100dvh] min-h-[600px] snap-start snap-always flex-col overflow-hidden px-6 pb-24 pt-16 md:px-16 md:pt-20',
        TONE_BG[tone],
      )}
    >
      <div
        className={cn('pointer-events-none absolute inset-0', TONE_GLOW[tone])}
        aria-hidden="true"
      />
      <Wordmark tone={tone} />
      <div
        className={cn(
          'relative mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col justify-center',
          active &&
            'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-4 motion-safe:fill-mode-both motion-safe:duration-700',
        )}
      >
        {children}
      </div>
    </section>
  );
}

function Wordmark({ tone }: { tone: SlideTone }) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-6 top-5 z-10 flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] md:inset-x-16',
        tone === 'dark' ? 'text-white' : 'text-brand-800',
      )}
    >
      <span className="bg-saffron-500 inline-block h-1.5 w-1.5 rounded-full" />
      SevaPremi
    </div>
  );
}

// ---------- primitives -------------------------------------------------------

function Eyebrow({ tone = 'light', children }: { tone?: SlideTone; children: ReactNode }) {
  return (
    <div
      className={cn(
        'mb-3 text-[11px] font-semibold uppercase tracking-[0.18em]',
        tone === 'dark' ? 'text-saffron-300' : 'text-brand-700',
      )}
    >
      {children}
    </div>
  );
}

function Title({
  tone = 'light',
  size = 'lg',
  children,
}: {
  tone?: SlideTone;
  size?: 'lg' | 'xl';
  children: ReactNode;
}) {
  return (
    <h2
      className={cn(
        'font-display text-balance font-semibold leading-[1.05] tracking-tight',
        size === 'xl'
          ? 'text-3xl sm:text-4xl md:text-5xl lg:text-6xl'
          : 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl',
        tone === 'dark' ? 'text-white' : 'text-ink',
      )}
    >
      {children}
    </h2>
  );
}

function Lede({ tone = 'light', children }: { tone?: SlideTone; children: ReactNode }) {
  return (
    <p
      className={cn(
        'mt-4 max-w-[60ch] text-pretty text-base leading-relaxed md:text-lg',
        tone === 'dark' ? 'text-white/75' : 'text-ink-muted',
      )}
    >
      {children}
    </p>
  );
}

function Accent({ tone = 'light', children }: { tone?: SlideTone; children: ReactNode }) {
  return (
    <span className={tone === 'dark' ? 'text-saffron-300' : 'text-saffron-700'}>{children}</span>
  );
}

/** Render a { pre, accent, post } heading from the content file. */
function titleParts(t: TitleParts, tone: SlideTone): ReactNode {
  return (
    <>
      {t.pre}
      {t.accent && <Accent tone={tone}>{t.accent}</Accent>}
      {t.post}
    </>
  );
}

function Bullets({ tone = 'light', items }: { tone?: SlideTone; items: ReactNode[] }) {
  return (
    <ul className="mt-5 flex flex-col gap-2.5">
      {items.map((it, i) => (
        <li
          key={i}
          className={cn(
            'relative pl-5 text-[15px] leading-relaxed',
            tone === 'dark' ? 'text-white/80' : 'text-ink',
          )}
        >
          <span className="bg-saffron-500 absolute left-0 top-[9px] h-1.5 w-1.5 rotate-45" />
          {it}
        </li>
      ))}
    </ul>
  );
}

// Secondary button on dark slides — hand-rolled so it never depends on
// overriding the light-surface outline variant.
const DARK_OUTLINE_BTN =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/30 px-7 py-3 text-base font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

// ---------- nav walkthrough (structure here, copy in intro.content.ts) -------

const NAV_HREF: Record<string, string> = Object.fromEntries(NAV_TOP_BAR.map((e) => [e.id, e.href]));

type AccentKey = 'primary' | 'indigo' | 'saffron' | 'terracotta' | 'success' | 'sage' | 'danger';

const ICON_WRAP: Record<AccentKey, string> = {
  primary: 'bg-brand-50 text-brand-700',
  indigo: 'bg-sevapremi-indigoDeep/10 text-sevapremi-indigoDeep',
  saffron: 'bg-saffron-50 text-saffron-700',
  terracotta: 'bg-sevapremi-terracotta/10 text-terracotta-700',
  success: 'bg-success/10 text-success',
  sage: 'bg-sevapremi-sageQuiet/20 text-sevapremi-sageQuiet',
  danger: 'bg-red-500/15 text-red-200',
};

const BTN_TONE: Record<
  AccentKey,
  'primary' | 'indigo' | 'saffron' | 'terracotta' | 'success' | 'danger'
> = {
  primary: 'primary',
  indigo: 'indigo',
  saffron: 'saffron',
  terracotta: 'terracotta',
  success: 'success',
  sage: 'primary',
  danger: 'danger',
};

// Structure for each nav slide — icon, accent colour and background tone.
// Copy (name/tagline/bullets/cta) lives in intro.content.ts, keyed by the
// same id.
const NAV_STRUCT: Record<string, { icon: LucideIcon; accent: AccentKey; tone: SlideTone }> = {
  problems: { icon: AlertCircle, accent: 'saffron', tone: 'sand' },
  'solution-marketplace': { icon: Sparkles, accent: 'terracotta', tone: 'light' },
  solvers: { icon: Users, accent: 'primary', tone: 'sand' },
  'action-circles': { icon: Target, accent: 'indigo', tone: 'light' },
  missions: { icon: Flame, accent: 'terracotta', tone: 'sand' },
  stories: { icon: BookOpen, accent: 'success', tone: 'light' },
  crisis: { icon: ShieldAlert, accent: 'danger', tone: 'dark' },
};

const FALLBACK_STRUCT = {
  icon: AlertCircle,
  accent: 'primary' as AccentKey,
  tone: 'light' as SlideTone,
};

type NavSlide = (typeof C.nav)[number] & { icon: LucideIcon; accent: AccentKey; tone: SlideTone };

const NAV_SLIDES: NavSlide[] = C.nav.map((n) => ({
  ...n,
  ...(NAV_STRUCT[n.id] ?? FALLBACK_STRUCT),
}));

function NavSlideBody({ d }: { d: NavSlide }) {
  const Icon = d.icon;
  const href = NAV_HREF[d.id] ?? '/';
  const dark = d.tone === 'dark';
  return (
    <div className="flex flex-col items-start">
      <div className="flex items-center gap-3">
        <span
          className={cn(
            'inline-flex h-12 w-12 items-center justify-center rounded-2xl',
            ICON_WRAP[d.accent],
          )}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        <span
          className={cn(
            'text-[11px] font-semibold uppercase tracking-[0.18em]',
            dark ? 'text-saffron-300' : 'text-brand-700',
          )}
        >
          {d.stage}
        </span>
      </div>
      <div className="mt-5">
        <Title tone={d.tone}>{d.name}</Title>
        <Lede tone={d.tone}>{d.tagline}</Lede>
      </div>
      <Bullets tone={d.tone} items={d.bullets} />
      <p className={cn('mt-5 text-sm font-medium', dark ? 'text-white/60' : 'text-ink-muted')}>
        {d.who}
      </p>
      <Link
        href={href}
        className={cn(
          buttonVariants({ variant: 'solid', tone: BTN_TONE[d.accent], size: 'lg' }),
          'mt-6',
        )}
      >
        {d.cta}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

// ---------- public slides ----------------------------------------------------

function CoverSlide() {
  const t = C.cover.title;
  return (
    <div className="flex flex-col items-center text-center">
      <Image
        src="/brand/sevapremi-logo.png"
        alt="SevaPremi"
        width={1052}
        height={316}
        priority
        className="h-9 w-auto sm:h-11 md:h-14"
      />
      <div className="mt-8 max-w-3xl">
        <span className="text-brand-700 text-[11px] font-semibold uppercase tracking-[0.18em]">
          {C.cover.eyebrow}
        </span>
        <h1 className="font-display text-ink mt-3 text-balance text-4xl font-semibold leading-[1.04] tracking-tight sm:text-5xl md:text-6xl">
          {t.pre}
          {t.accent && <Accent>{t.accent}</Accent>}
          {t.post}
        </h1>
        <p className="text-ink-muted mx-auto mt-4 max-w-[52ch] text-pretty text-base leading-relaxed md:text-lg">
          {C.cover.lede}
        </p>
        <div className="font-display text-saffron-700 mt-3 text-lg tracking-wide">
          {C.cover.tagline}
        </div>
      </div>
      <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row">
        <Link
          href="/coming-soon/join"
          className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'lg' })}
        >
          {C.cover.joinCta}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          href="/coming-soon/problems"
          className={buttonVariants({ variant: 'outline', tone: 'primary', size: 'lg' })}
        >
          {C.cover.browseCta}
        </Link>
      </div>
      <div className="text-ink-muted mt-10 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] motion-safe:animate-bounce">
        <ArrowDown className="h-4 w-4" aria-hidden="true" />
        {C.cover.scrollHint}
      </div>
    </div>
  );
}

function WhatSlide() {
  return (
    <div>
      <Eyebrow tone="sand">{C.what.eyebrow}</Eyebrow>
      <Title tone="sand">{titleParts(C.what.title, 'sand')}</Title>
      <Lede tone="sand">{C.what.lede}</Lede>
      <div className="mt-8 grid gap-3 md:grid-cols-3">
        {C.what.cards.map((c) => (
          <div key={c.title} className="border-brand-700/15 bg-surface rounded-2xl border p-5">
            <h3 className="font-display text-brand-800 text-lg font-semibold tracking-tight">
              {c.title}
            </h3>
            <p className="text-ink-muted mt-1.5 text-sm leading-relaxed">{c.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function WhySlide() {
  return (
    <div>
      <Eyebrow>{C.why.eyebrow}</Eyebrow>
      <Title>{titleParts(C.why.title, 'light')}</Title>
      <Lede>{C.why.lede}</Lede>
      <div className="mt-6 flex max-w-3xl flex-wrap gap-2">
        {C.why.pills.map((p) => (
          <Chip key={p} tone="label">
            {p}
          </Chip>
        ))}
      </div>
      <blockquote className="border-saffron-500 font-display text-brand-800 mt-9 max-w-[44ch] border-l-[3px] pl-5 text-xl italic leading-snug md:text-2xl">
        {C.why.quote}
      </blockquote>
    </div>
  );
}

function HowSlide() {
  return (
    <div>
      <Eyebrow tone="dark">{C.how.eyebrow}</Eyebrow>
      <Title tone="dark">{titleParts(C.how.title, 'dark')}</Title>
      <Lede tone="dark">{C.how.lede}</Lede>
      <div className="mt-8 grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-6">
        {C.how.steps.map((s, i) => (
          <div
            key={s.title}
            className="flex min-h-[136px] flex-col gap-1.5 rounded-xl border border-white/15 bg-white/5 p-4"
          >
            <div className="font-display text-saffron-300 text-2xl leading-none">
              {String(i + 1).padStart(2, '0')}
            </div>
            <div className="text-base font-semibold tracking-tight text-white">{s.title}</div>
            <p className="text-[13px] leading-snug text-white/70">{s.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function InsideSlide() {
  return (
    <div>
      <Eyebrow tone="sand">{C.inside.eyebrow}</Eyebrow>
      <Title tone="sand">{titleParts(C.inside.title, 'sand')}</Title>
      <Lede tone="sand">{C.inside.lede}</Lede>
      <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {NAV_SLIDES.map((d) => {
          const Icon = d.icon;
          return (
            <div
              key={d.id}
              className="border-brand-700/15 bg-surface flex items-center gap-3 rounded-xl border p-3"
            >
              <span
                className={cn(
                  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                  ICON_WRAP[d.accent],
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="text-brand-800 truncate text-sm font-semibold">{d.name}</div>
                <div className="text-ink-muted truncate text-[11px]">{d.stage}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- gate -------------------------------------------------------------

function GateSlide() {
  const t = C.gate.title;
  return (
    <div className="flex flex-col items-start">
      <span className="text-saffron-200 inline-flex w-fit items-center rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider">
        {C.gate.badge}
      </span>
      <h2 className="font-display mt-4 text-balance text-3xl font-semibold leading-[1.06] tracking-tight text-white sm:text-4xl md:text-5xl">
        {t.pre}
        {t.accent && <Accent tone="dark">{t.accent}</Accent>}
        {t.post}
      </h2>
      <Lede tone="dark">{C.gate.lede}</Lede>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/coming-soon/join"
          className={buttonVariants({ variant: 'solid', tone: 'saffron', size: 'lg' })}
        >
          {C.gate.joinCta}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link href="/coming-soon/login" className={DARK_OUTLINE_BTN}>
          {C.gate.loginCta}
        </Link>
      </div>
      <Link
        href="/coming-soon/problems"
        className={cn(
          buttonVariants({ variant: 'link', tone: 'saffron' }),
          'text-saffron-200 mt-5',
        )}
      >
        {C.gate.browseCta}
      </Link>
    </div>
  );
}

// ---------- closing slides ---------------------------------------------------

function RolesSlide() {
  return (
    <div>
      <Eyebrow>{C.roles.eyebrow}</Eyebrow>
      <Title>{titleParts(C.roles.title, 'light')}</Title>
      <Lede>{C.roles.lede}</Lede>
      <div className="mt-7 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {C.roles.items.map((r) => (
          <Link
            key={r.title}
            href={r.href}
            className="border-brand-700/15 bg-surface hover:border-brand-700/30 hover:bg-brand-50 focus-visible:outline-ring rounded-2xl border p-4 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <h3 className="font-display text-brand-800 text-base font-semibold tracking-tight">
              {r.title}
            </h3>
            <p className="text-ink-muted mt-1 text-[13px] leading-snug">{r.body}</p>
          </Link>
        ))}
      </div>
      <Link
        href="/coming-soon/join"
        className={cn(buttonVariants({ variant: 'solid', tone: 'primary', size: 'lg' }), 'mt-7')}
      >
        {C.roles.cta}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

function TrustSlide() {
  return (
    <div>
      <Eyebrow tone="dark">{C.trust.eyebrow}</Eyebrow>
      <Title tone="dark">{titleParts(C.trust.title, 'dark')}</Title>
      <div className="mt-8 grid gap-3 md:grid-cols-3">
        {C.trust.items.map((it) => (
          <div key={it.title} className="rounded-2xl border border-white/15 bg-white/5 p-5">
            <h3 className="font-display text-saffron-300 text-lg font-semibold tracking-tight">
              {it.title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-white/75">{it.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function RegisterSlide() {
  return (
    <div className="flex flex-col items-start">
      <Eyebrow tone="sand">{C.register.eyebrow}</Eyebrow>
      <Title tone="sand" size="xl">
        {titleParts(C.register.title, 'sand')}
      </Title>
      <Lede tone="sand">{C.register.lede}</Lede>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/coming-soon/join"
          className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'lg' })}
        >
          {C.register.joinCta}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          href="/coming-soon/login"
          className={buttonVariants({ variant: 'outline', tone: 'primary', size: 'lg' })}
        >
          {C.register.loginCta}
        </Link>
      </div>
    </div>
  );
}

function CollaborateSlide() {
  return (
    <div>
      <Eyebrow>{C.collaborate.eyebrow}</Eyebrow>
      <Title>{titleParts(C.collaborate.title, 'light')}</Title>
      <Lede>{C.collaborate.lede}</Lede>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className={buttonVariants({ variant: 'solid', tone: 'indigo', size: 'lg' })}
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          {CONTACT_EMAIL}
        </a>
        <a
          href={WHATSAPP_CONTACT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: 'outline', tone: 'primary', size: 'lg' })}
        >
          WhatsApp {WHATSAPP_CONTACT_DISPLAY}
        </a>
      </div>
    </div>
  );
}

function ShareSlide() {
  return (
    <div className="flex flex-col items-start">
      <Eyebrow tone="dark">{C.share.eyebrow}</Eyebrow>
      <Title tone="dark">{titleParts(C.share.title, 'dark')}</Title>
      <Lede tone="dark">{C.share.lede}</Lede>
      <div className="mt-7">
        <ShareBar
          url={`${process.env.NEXT_PUBLIC_APP_URL ?? 'https://sevapremi.com'}/intro`}
          title={C.share.shareTitle}
        />
      </div>
      <a
        href={WHATSAPP_COMMUNITY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: 'solid', tone: 'success', size: 'lg' }), 'mt-5')}
      >
        {C.share.communityCta}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </a>
      <div className="mt-10 flex w-full flex-col items-start gap-4 border-t border-white/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="font-display text-saffron-300 text-lg">{C.share.tagline}</div>
          <div className="mt-1 text-sm text-white/60">{C.share.taglineSub}</div>
        </div>
        <Link
          href="/coming-soon/join"
          className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'lg' })}
        >
          {C.share.joinCta}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

// ---------- assembly ---------------------------------------------------------

function publicSlides(): SlideDef[] {
  return [
    { key: 'cover', tone: 'light', label: 'Welcome', render: () => <CoverSlide /> },
    { key: 'what', tone: 'sand', label: 'What it is', render: () => <WhatSlide /> },
    { key: 'why', tone: 'light', label: 'Why it matters', render: () => <WhySlide /> },
    { key: 'how', tone: 'dark', label: 'How it works', render: () => <HowSlide /> },
    { key: 'inside', tone: 'sand', label: 'What’s inside', render: () => <InsideSlide /> },
  ];
}

function gateSlide(): SlideDef {
  return { key: 'gate', tone: 'dark', label: 'Join to continue', render: () => <GateSlide /> };
}

function gatedSlides(): SlideDef[] {
  const nav: SlideDef[] = NAV_SLIDES.map((d) => ({
    key: `nav-${d.id}`,
    tone: d.tone,
    label: d.name,
    render: () => <NavSlideBody d={d} />,
  }));
  return [
    ...nav,
    { key: 'roles', tone: 'light', label: 'Find your role', render: () => <RolesSlide /> },
    { key: 'trust', tone: 'dark', label: 'Built on trust', render: () => <TrustSlide /> },
    { key: 'register', tone: 'sand', label: 'Join', render: () => <RegisterSlide /> },
    { key: 'collaborate', tone: 'light', label: 'Collaborate', render: () => <CollaborateSlide /> },
    { key: 'share', tone: 'dark', label: 'Share', render: () => <ShareSlide /> },
  ];
}

/**
 * Build the slide set for the deck. Guests get the public hook + a register
 * gate; signed-in members get the whole tour. Gated slide nodes are never
 * constructed for guests.
 */
export function getIntroSlides(authed: boolean): SlideDef[] {
  return authed ? [...publicSlides(), ...gatedSlides()] : [...publicSlides(), gateSlide()];
}
