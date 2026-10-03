import type { ComponentType } from 'react';
import { getTranslations } from 'next-intl/server';
import { buttonVariants } from '@sevapremi/ui';
import { TrackedHomeLink } from './TrackedHomeLink';

/**
 * Solver Mandala (P4.7) — the ecosystem hero infographic. A contemporary rangoli:
 * six participant petals (top-centred icon + two-line name + divider + two-line
 * role, one harmonised pastel each) around the SevaPremi hub, wrapped in three
 * dotted rings — one hue each — labelled Blueprints → Action → Replication (a
 * coloured BIG LABEL + subtitle at 12 o'clock). Radial connectors read the hub.
 *
 * Static, JS-free inline SVG (only the cached brand logo is an image). Renders at
 * every breakpoint — capped on desktop, edge-to-edge on mobile. It's an
 * informational graphic (role="img" with a full text label), so nothing inside
 * is an interactive target that could fall below 44px on small screens.
 * Design spec: .claude/plans/p4.7-home-participation-rethink.md.
 */

type IconInner = ComponentType;

// 24×24 line icons — bare paths; the wrapper sets stroke colour + geometry.
const PeopleIcon: IconInner = () => (
  <path d="M9 10a2.6 2.6 0 1 0 0-5.2A2.6 2.6 0 0 0 9 10zM15.5 10.5a2.2 2.2 0 1 0 0-4.4M4 19c0-2.8 2.2-5 5-5s5 2.2 5 5M14.2 14.4c1.9.3 3.8 2 3.8 4.6" />
);
const BulbIcon: IconInner = () => (
  <path d="M9.2 18h5.6M10 21h4M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.1 1.4 1.3 2.4h5c.2-1 .6-1.8 1.3-2.4A6 6 0 0 0 12 3z" />
);
const MentorIcon: IconInner = () => (
  <path d="M9 10.5a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4zM3.5 19.5c0-3 2.5-5.5 5.5-5.5M17.6 9.1c-.9-1.7-3.6-1.3-3.6.9 0 1.6 2.1 3 3.6 4 1.5-1 3.6-2.4 3.6-4 0-2.2-2.7-2.6-3.6-.9z" />
);
const InstitutionIcon: IconInner = () => (
  <path d="M3 21h18M5 21V9.5M9.3 21V9.5M14.7 21V9.5M19 21V9.5M3 9.5l9-5.5 9 5.5z" />
);
const HeartIcon: IconInner = () => (
  <path d="M20 9.2c0 2.2-1.5 3.9-3 5.4l-5 4.9-5-4.9c-1.5-1.5-3-3.2-3-5.4A4.6 4.6 0 0 1 12 6.2 4.6 4.6 0 0 1 20 9.2z" />
);
const ChartIcon: IconInner = () => <path d="M4 4v16h16M8 16v-5M12.5 16V8M17 16v-3" />;

type Petal = {
  key: string;
  t1: string;
  t2: string;
  // role kept as one string for the mobile tile + aria; r1/r2 are the SVG's two lines.
  role: string;
  r1: string;
  r2: string;
  fill: string;
  stroke: string;
  iconStroke: string;
  Icon: IconInner;
  rot: number;
  cx: number;
  cy: number;
};

// Clockwise from 12 o'clock. Content-centre at radius 198 from the hub (380,380).
// One harmonised pastel per group; names stay ink for contrast.
const PETALS: Petal[] = [
  {
    key: 'citizens',
    t1: 'Citizens &',
    t2: 'Change Leaders',
    role: 'Identify local problems.',
    r1: 'Identify local',
    r2: 'problems.',
    fill: '#F6E6C4',
    stroke: '#DFA94F',
    iconStroke: '#B07C2F',
    Icon: PeopleIcon,
    rot: 0,
    cx: 380,
    cy: 182,
  },
  {
    key: 'innovators',
    t1: 'Innovators',
    t2: '& Experts',
    role: 'Design solution blueprints.',
    r1: 'Design solution',
    r2: 'blueprints.',
    fill: '#CBE4E0',
    stroke: '#66ABA3',
    iconStroke: '#2C7A72',
    Icon: BulbIcon,
    rot: 60,
    cx: 551.5,
    cy: 281,
  },
  {
    key: 'fellows',
    t1: 'SevaSaathi Fellows',
    t2: '& Mentors',
    role: 'Implement and mentor.',
    r1: 'Implement',
    r2: 'and mentor.',
    fill: '#F5DCD1',
    stroke: '#D68C71',
    iconStroke: '#B85C3E',
    Icon: MentorIcon,
    rot: 120,
    cx: 551.5,
    cy: 479,
  },
  {
    key: 'institutions',
    t1: 'NGOs · Government',
    t2: 'Corporates',
    role: 'Scale implementation.',
    r1: 'Scale',
    r2: 'implementation.',
    fill: '#DADCEF',
    stroke: '#8A93C6',
    iconStroke: '#4A5296',
    Icon: InstitutionIcon,
    rot: 180,
    cx: 380,
    cy: 578,
  },
  {
    key: 'donors',
    t1: 'Donors · NRIs',
    t2: 'Collaborators',
    role: 'Fund proven solutions.',
    r1: 'Fund proven',
    r2: 'solutions.',
    fill: '#DDE6CF',
    stroke: '#9DB07C',
    iconStroke: '#5E6B45',
    Icon: HeartIcon,
    rot: 240,
    cx: 208.5,
    cy: 479,
  },
  {
    key: 'researchers',
    t1: 'Researchers &',
    t2: 'Learning Partners',
    role: 'Measure and improve impact.',
    r1: 'Measure &',
    r2: 'improve impact.',
    fill: '#E7E2D8',
    stroke: '#AAA394',
    iconStroke: '#6B6559',
    Icon: ChartIcon,
    rot: 300,
    cx: 208.5,
    cy: 281,
  },
];

// Each ring gets its own hue: a brighter tone for the dotted line, a darker tint
// for the label text (the dark tint keeps the label ≥4.5:1 on the khadi band).
type Ring = {
  key: string;
  r: number;
  label: string;
  sub: string;
  ly: number;
  dot: string;
  ink: string;
  mw: number; // mask width — the 12-o'clock gap the label sits in
};
const RINGS: Ring[] = [
  {
    key: 'replication',
    r: 362,
    label: 'REPLICATION',
    sub: 'Impact Across Communities',
    ly: 4,
    dot: '#3F9C8C',
    ink: '#2A6E62',
    mw: 138,
  },
  {
    key: 'action',
    r: 330,
    label: 'ACTION',
    sub: 'Missions · Action Circles',
    ly: 42,
    dot: '#E0873A',
    ink: '#A85A22',
    mw: 118,
  },
  {
    key: 'blueprints',
    r: 298,
    label: 'BLUEPRINTS',
    sub: 'Co-Creation Hubs · Templates · Playbooks',
    ly: 80,
    dot: '#5A6BB5',
    ink: '#3A4488',
    mw: 194,
  },
];

// Section background (bg-surface-sunken) — used to knock a clean gap in each
// dotted ring where its label sits, so the dots don't run through the text.
const BAND_BG = '#FAF6EE';

const STATS = ['100+ Blueprints', '100+ Action Circles', '100+ Localities'];

// teardrop petal, tip toward the hub — local coords, rotated around (380,380).
// Bulb radius 78 (was 70) centred at radius 198, so the petals sit larger on
// desktop and the two name lines + two role lines clear the fill comfortably.
const PETAL_D =
  'M 0 -118 C -18 -150 -78 -162 -78 -198 A 78 78 0 1 1 78 -198 C 78 -162 18 -150 0 -118 Z';
// concentric inner petal (~0.62 about the bulb centre 0,-198) — a soft layered core
const INNER_PETAL_D =
  'M 0 -148.4 C -11.2 -168.2 -48.4 -175.7 -48.4 -198 A 48.4 48.4 0 1 1 48.4 -198 C 48.4 -175.7 11.2 -168.2 0 -148.4 Z';
// unit vector (sin, -cos) per petal angle, for the radial connectors
const DEG = Math.PI / 180;

// Static per-petal tile classes for the mobile grid — full literals so Tailwind's
// JIT keeps them (dynamic `bg-[${hex}]` would be purged). Mirrors each petal's fill/stroke.
const TILE_CLASS: Record<string, string> = {
  citizens: 'bg-[#F6E6C4] border-[#DFA94F]',
  innovators: 'bg-[#CBE4E0] border-[#66ABA3]',
  fellows: 'bg-[#F5DCD1] border-[#D68C71]',
  institutions: 'bg-[#DADCEF] border-[#8A93C6]',
  donors: 'bg-[#DDE6CF] border-[#9DB07C]',
  researchers: 'bg-[#E7E2D8] border-[#AAA394]',
};

// Petal icon: 24px art scaled 1.35 (~32px), centred on cx and seated near the top
// of the bulb. Base stroke 1.35 keeps the visual weight ~1.8 after the scale.
function petalIcon(p: Petal) {
  return (
    <g
      transform={`translate(${p.cx - 16.2} ${p.cy - 64.2}) scale(1.35)`}
      fill="none"
      stroke={p.iconStroke}
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <p.Icon />
    </g>
  );
}

// Standalone 24×24 icon for the mobile tile grid (HTML context, not the mandala SVG).
function tileIcon(p: Petal) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke={p.iconStroke}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <p.Icon />
    </svg>
  );
}

export async function SolverMandala({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'homeV3.mandala' });

  return (
    <section className="bg-surface-sunken" aria-labelledby="mandala-heading">
      <div className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6 sm:py-16 lg:px-8">
        <p className="text-terracotta-700 text-xs font-semibold uppercase tracking-[0.14em]">
          {t('kicker')}
        </p>
        <h2
          id="mandala-heading"
          className="font-display text-title sm:text-title-lg text-ink mt-3 text-balance font-bold tracking-tight"
        >
          {t('title')}
          <span className="text-terracotta-700">.</span>
        </h2>
        <p className="text-body text-ink-muted mx-auto mt-2.5 max-w-xl">{t('subline')}</p>

        {/* SVG mandala on ≥sm (capped at 600px); a legible tile grid replaces it on mobile,
            where the scaled-down artwork text would drop below a readable size. */}
        <div className="mt-6">
          <svg
            viewBox="0 -24 760 784"
            className="mx-auto hidden w-full max-w-[600px] font-sans sm:block"
            role="img"
            aria-label={t('svgAlt')}
          >
            <defs>
              <filter id="mandala-disc-shadow" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow
                  dx="0"
                  dy="2"
                  stdDeviation="6"
                  floodColor="#14181F"
                  floodOpacity="0.12"
                />
              </filter>
            </defs>

            {/* dotted rings — one hue per layer, evenly spaced round dots */}
            {RINGS.map((r) => (
              <circle
                key={r.key}
                cx="380"
                cy="380"
                r={r.r}
                fill="none"
                stroke={r.dot}
                strokeOpacity={0.75}
                strokeWidth={3.4}
                strokeLinecap="round"
                strokeDasharray="0.1 13"
              />
            ))}

            {/* radial connectors: halo → each petal (very thin — the hub) */}
            {PETALS.map((p) => {
              const ux = Math.sin(p.rot * DEG);
              const uy = -Math.cos(p.rot * DEG);
              return (
                <line
                  key={p.key}
                  x1={380 + ux * 99}
                  y1={380 + uy * 99}
                  x2={380 + ux * 120}
                  y2={380 + uy * 120}
                  stroke="#14181F"
                  strokeOpacity={0.12}
                  strokeWidth={1}
                />
              );
            })}

            {/* six participant petals — outer shape, soft inner petal, centre vein */}
            {PETALS.map((p) => (
              <g key={p.key}>
                <g transform={`translate(380 380) rotate(${p.rot})`}>
                  <path
                    d={PETAL_D}
                    fill={p.fill}
                    stroke={p.stroke}
                    strokeOpacity={0.55}
                    strokeWidth={1.5}
                  />
                  <path
                    d={INNER_PETAL_D}
                    fill="#FFFFFF"
                    fillOpacity={0.42}
                    stroke={p.stroke}
                    strokeOpacity={0.3}
                    strokeWidth={1}
                  />
                  <line
                    x1={0}
                    y1={-126}
                    x2={0}
                    y2={-160}
                    stroke={p.stroke}
                    strokeOpacity={0.45}
                    strokeWidth={1}
                    strokeLinecap="round"
                  />
                </g>
                {petalIcon(p)}
                <text
                  x={p.cx}
                  y={p.cy - 14}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill="#14181F"
                >
                  {p.t1}
                </text>
                <text
                  x={p.cx}
                  y={p.cy + 1}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="700"
                  fill="#14181F"
                >
                  {p.t2}
                </text>
                <line
                  x1={p.cx - 15}
                  y1={p.cy + 10}
                  x2={p.cx + 15}
                  y2={p.cy + 10}
                  stroke={p.stroke}
                  strokeOpacity={0.85}
                  strokeWidth={1.4}
                />
                <text x={p.cx} y={p.cy + 22} textAnchor="middle" fontSize="11" fill="#5B5D66">
                  {p.r1}
                </text>
                <text x={p.cx} y={p.cy + 34} textAnchor="middle" fontSize="11" fill="#5B5D66">
                  {p.r2}
                </text>
              </g>
            ))}

            {/* ring labels at 12 o'clock: BIG coloured LABEL + subtitle (no icons) */}
            {RINGS.map((r) => (
              <g key={r.key}>
                <rect x={380 - r.mw / 2} y={r.ly - 6} width={r.mw} height={27} fill={BAND_BG} />
                <text
                  x="380"
                  y={r.ly + 6}
                  textAnchor="middle"
                  fontSize="13.5"
                  fontWeight="800"
                  letterSpacing="3.2"
                  fill={r.ink}
                >
                  {r.label}
                </text>
                <text x="380" y={r.ly + 18} textAnchor="middle" fontSize="9" fill="#5B5D66">
                  {r.sub}
                </text>
              </g>
            ))}

            {/* centre: shadowed white disc + inner hairline seal + saffron halo + brand logo */}
            <circle cx="380" cy="380" r="90" fill="#FFFFFF" filter="url(#mandala-disc-shadow)" />
            <circle
              cx="380"
              cy="380"
              r="83"
              fill="none"
              stroke="#1E2A5E"
              strokeOpacity={0.14}
              strokeWidth={1}
            />
            <circle
              cx="380"
              cy="380"
              r="98"
              fill="none"
              stroke="#E37633"
              strokeOpacity={0.5}
              strokeWidth={1.5}
            />
            <image
              href="/brand/sevapremi-logo.png"
              x="311"
              y="349"
              width="138"
              height="41"
              preserveAspectRatio="xMidYMid meet"
            />
            <text
              x="380"
              y="406"
              textAnchor="middle"
              fill="#1E2A5E"
              fontSize="10.5"
              fontWeight="600"
            >
              From Problems to
            </text>
            <text
              x="380"
              y="420"
              textAnchor="middle"
              fill="#1E2A5E"
              fontSize="10.5"
              fontWeight="600"
            >
              Proven Solutions.
            </text>
          </svg>

          {/* Mobile: six readable tiles mirroring the petals (icon + name + role). */}
          <ul className="grid grid-cols-2 gap-2.5 text-left sm:hidden" role="list">
            {PETALS.map((p) => (
              <li key={p.key} className={`rounded-2xl border p-3 ${TILE_CLASS[p.key]}`}>
                {tileIcon(p)}
                <p className="text-ink mt-2 text-sm font-bold leading-tight">
                  {p.t1} {p.t2}
                </p>
                <p className="text-ink-muted mt-1 text-xs leading-snug">{p.role}</p>
              </li>
            ))}
          </ul>

          {/* Mobile: the three flow rings as an inline legend under the tiles. */}
          <ol
            className="text-ink-muted mt-3 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-xs font-semibold sm:hidden"
            aria-label={t('flowAria')}
          >
            {RINGS.slice()
              .reverse()
              .map((r, i) => (
                <li key={r.key} className="flex items-center gap-1.5">
                  {i > 0 && <span aria-hidden="true">→</span>}
                  <span className="text-accent-indigo">{r.label}</span>
                </li>
              ))}
          </ol>
        </div>

        <ul className="mt-8 flex flex-wrap justify-center gap-2" role="list">
          {STATS.map((s) => (
            <li
              key={s}
              className="border-border text-accent-indigo rounded-full border bg-white/70 px-3.5 py-1.5 text-sm font-semibold"
            >
              {s}
            </li>
          ))}
        </ul>

        <p className="text-ink-muted mx-auto mt-5 max-w-lg text-sm italic">{t('caption')}</p>

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <TrackedHomeLink
            href="/cocreation-hub#ecosystem"
            event="home_mandala_cta_click"
            ctaId="explore-ecosystem"
            locale={locale}
            className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'lg' })}
          >
            {t('primaryCta')}
          </TrackedHomeLink>
          <TrackedHomeLink
            href="/cocreation-hub#apply"
            event="home_mandala_cta_click"
            ctaId="start-hub"
            locale={locale}
            className="text-ink-muted flex min-h-[44px] items-center text-sm font-medium underline decoration-1 underline-offset-4 hover:text-[rgb(var(--brand-700))]"
          >
            {t('secondaryCta')}
          </TrackedHomeLink>
        </div>
      </div>
    </section>
  );
}
