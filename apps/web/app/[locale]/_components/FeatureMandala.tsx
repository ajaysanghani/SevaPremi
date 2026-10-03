import type { ComponentType } from 'react';

/**
 * Feature Mandala v3 (P4.14) — the whole platform as a TWO-LAYER rangoli.
 *
 * Inner layer: eight large petals, the core loop in order, starting with the
 * people — SevaPremi Members → Problem Directory → Solution Blueprints →
 * Action Circles → CoCreation Hubs → SevaSaathi Fellowship → Sneh Milan →
 * Samaj Vikas. Outer layer: eight smaller petals nestled into the gaps at
 * 22.5°, each wearing its FAMILY's hue so colour = grouping (Crisis rides
 * with Problems in gold, Solvers with Solutions in teal, Funding + Missions
 * flank Action in terracotta, and so on).
 *
 * Static, JS-free inline SVG on ≥sm — every petal is a native <a> link
 * (keyboard navigable; only the cached brand logo is an image). A readable
 * 16-tile link grid replaces it on mobile. Petal paths are generated
 * parametrically so both layers share one teardrop geometry.
 *
 * Plan: .claude/plans/p4.14-feature-mandala.md (§10 v3).
 */

type IconInner = ComponentType;

// 24×24 line icons — bare paths; wrappers set stroke colour + geometry.
const PeopleIcon: IconInner = () => (
  <path d="M9 10a2.6 2.6 0 1 0 0-5.2A2.6 2.6 0 0 0 9 10zM15.5 10.5a2.2 2.2 0 1 0 0-4.4M4 19c0-2.8 2.2-5 5-5s5 2.2 5 5M14.2 14.4c1.9.3 3.8 2 3.8 4.6" />
);
const MegaphoneIcon: IconInner = () => (
  <path d="M3 11v3l11 4V7L3 11zM14 8.5c2.5 0 4.5 1.6 4.5 3s-2 3-4.5 3M6 14.5V19c0 .8.7 1.5 1.5 1.5S9 19.8 9 19v-3.4" />
);
const BulbIcon: IconInner = () => (
  <path d="M9.2 18h5.6M10 21h4M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.1 1.4 1.3 2.4h5c.2-1 .6-1.8 1.3-2.4A6 6 0 0 0 12 3z" />
);
const TargetIcon: IconInner = () => (
  <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" />
);
const RocketIcon: IconInner = () => (
  <path d="M12 15c-1-3 0-7.5 4.5-10.5 1.5 1 2.5 2.5 3 4.5-3 4.5-7.5 5.5-10.5 4.5M9 12l-4 1.5L8.5 17M12 15l1.5 4L17 15.5M6 18c-1 1-1.5 3-1.5 3s2-.5 3-1.5" />
);
const GraduationIcon: IconInner = () => (
  <path d="M3 9.5l9-4.5 9 4.5-9 4.5-9-4.5zM7 12v4.5c0 1 2.2 2.5 5 2.5s5-1.5 5-2.5V12M21 9.5V15" />
);
const HeartIcon: IconInner = () => (
  <path d="M20 9.2c0 2.2-1.5 3.9-3 5.4l-5 4.9-5-4.9c-1.5-1.5-3-3.2-3-5.4A4.6 4.6 0 0 1 12 6.2 4.6 4.6 0 0 1 20 9.2z" />
);
const SproutIcon: IconInner = () => (
  <path d="M12 21v-8M12 13c0-3.3-2.7-6-6-6 0 3.3 2.7 6 6 6zM12 11c0-3.9 3.1-7 7-7 0 3.9-3.1 7-7 7z" />
);
const ShieldIcon: IconInner = () => (
  <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3zM12 8v4M12 15v.01" />
);
const SparklesIcon: IconInner = () => (
  <path d="M11 5l1.7 4.3L17 11l-4.3 1.7L11 17l-1.7-4.3L5 11l4.3-1.7L11 5zM18.5 14.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z" />
);
const HandCoinsIcon: IconInner = () => (
  <path d="M8 7.5a3 3 0 1 0 0-.01M3 20c0-2.5 2.2-4.5 5-4.5s5 2 5 4.5M14.5 12.5l4-4M20 14c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z" />
);
const FlameIcon: IconInner = () => (
  <path d="M12 21c-3.4 0-6-2.4-6-5.6 0-2.4 1.5-4.2 2.9-6.1 1.1 1 1.8 2 2 3.4 1.4-1.7 2-4.2 1.7-6.4 3.3 1.6 5.4 4.9 5.4 8.4 0 3.9-2.6 6.3-6 6.3z" />
);
const CompassIcon: IconInner = () => (
  <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.2 8.8l-1.8 4.6-4.6 1.8 1.8-4.6 4.6-1.8z" />
);
const RouteIcon: IconInner = () => (
  <path d="M9 20l-5-1.8V5l5 1.8L15 5l5 1.8V20l-5-1.8L9 20zM9 6.8V20M15 5v13.2" />
);
const BagIcon: IconInner = () => <path d="M6 8h12l1 13H5L6 8zM9 10.5V7a3 3 0 0 1 6 0v3.5" />;
const BookIcon: IconInner = () => (
  <path d="M12 6.5C10.5 5 8.5 4.5 6 4.5c-1 0-2 .1-3 .4v13.6c1-.3 2-.4 3-.4 2.5 0 4.5.5 6 2 1.5-1.5 3.5-2 6-2 1 0 2 .1 3 .4V4.9c-1-.3-2-.4-3-.4-2.5 0-4.5.5-6 2zM12 6.5v13.6" />
);

// Family palettes — colour is the grouping: an outer petal wears its family's
// hue so related petals read as one flowing band around the wheel.
export type FamilyKey =
  | 'saffron'
  | 'gold'
  | 'teal'
  | 'terracotta'
  | 'sky'
  | 'indigo'
  | 'rose'
  | 'green'
  | 'stone';

type Palette = { fill: string; light: string; stroke: string; ink: string };

export const FAMILY_PALETTE: Record<FamilyKey, Palette> = {
  saffron: { fill: '#FADFC0', light: '#FCEFDD', stroke: '#E08A3C', ink: '#9A5513' },
  gold: { fill: '#F6E6C4', light: '#FBF3E2', stroke: '#DFA94F', ink: '#8A5E1E' },
  teal: { fill: '#CBE4E0', light: '#E5F2F0', stroke: '#66ABA3', ink: '#22645C' },
  terracotta: { fill: '#F5DCD1', light: '#FAEDE8', stroke: '#D68C71', ink: '#A34A2C' },
  sky: { fill: '#D7E5F1', light: '#EBF2F8', stroke: '#7FA8CB', ink: '#33628A' },
  indigo: { fill: '#DADCEF', light: '#ECEEF7', stroke: '#8A93C6', ink: '#3D4585' },
  rose: { fill: '#F3DBE3', light: '#F9EDF1', stroke: '#CE8FA6', ink: '#A04E6E' },
  green: { fill: '#DDE6CF', light: '#EEF3E7', stroke: '#9DB07C', ink: '#54613C' },
  stone: { fill: '#E7E2D8', light: '#F3F0EA', stroke: '#AAA394', ink: '#5F5A4E' },
};

export type MandalaPetal = {
  key: string;
  href: string;
  t1: string;
  t2?: string;
  role: string; // one string for mobile tile + aria
  r1?: string;
  r2?: string; // inner petals: two role lines
  orole?: string; // outer petals: single short role line
  family: FamilyKey;
  layer: 'inner' | 'outer';
  rot: number;
  Icon: IconInner;
};

// Inner ring — the core loop, clockwise from 12 o'clock, people first.
export const INNER_PETALS: MandalaPetal[] = [
  { key: 'members', href: '/coming-soon/members', t1: 'SevaPremi', t2: 'Members', role: 'The people powering every solution.', r1: 'The people powering', r2: 'every solution.', family: 'saffron', layer: 'inner', rot: 0, Icon: PeopleIcon }, // prettier-ignore
  { key: 'problems', href: '/coming-soon/problems', t1: 'Problem', t2: 'Directory', role: 'Report & verify local problems.', r1: 'Report & verify', r2: 'local problems.', family: 'gold', layer: 'inner', rot: 45, Icon: MegaphoneIcon }, // prettier-ignore
  { key: 'blueprints', href: '/coming-soon/solution-marketplace', t1: 'Solution', t2: 'Blueprints', role: 'Proven, replicable solutions.', r1: 'Proven, replicable', r2: 'solutions.', family: 'teal', layer: 'inner', rot: 90, Icon: BulbIcon }, // prettier-ignore
  { key: 'circles', href: '/coming-soon/action-circles', t1: 'Action', t2: 'Circles', role: 'Teams that act on the ground.', r1: 'Teams that act', r2: 'on the ground.', family: 'terracotta', layer: 'inner', rot: 135, Icon: TargetIcon }, // prettier-ignore
  { key: 'hubs', href: '/cocreation-hub', t1: 'CoCreation', t2: 'Hubs', role: 'Campus & community chapters.', r1: 'Campus & community', r2: 'chapters.', family: 'sky', layer: 'inner', rot: 180, Icon: RocketIcon }, // prettier-ignore
  { key: 'fellowship', href: '/be-a-sevapremi-saathi', t1: 'SevaSaathi', t2: 'Fellowship', role: 'Grow as a changemaker.', r1: 'Grow as a', r2: 'changemaker.', family: 'indigo', layer: 'inner', rot: 225, Icon: GraduationIcon }, // prettier-ignore
  { key: 'snehmilan', href: '/sneh-milan', t1: 'Sneh Milan', role: 'Gatherings that build bonds.', r1: 'Gatherings that', r2: 'build bonds.', family: 'rose', layer: 'inner', rot: 270, Icon: HeartIcon }, // prettier-ignore
  { key: 'samajvikas', href: '/samaj-vikas', t1: 'Samaj Vikas', role: 'Community uplift programs.', r1: 'Community uplift', r2: 'programs.', family: 'green', layer: 'inner', rot: 315, Icon: SproutIcon }, // prettier-ignore
];

// Outer ring — nestled in the gaps, each petal in its family's hue.
export const OUTER_PETALS: MandalaPetal[] = [
  { key: 'crisis', href: '/coming-soon/crisis', t1: 'Crisis', t2: 'Response', role: 'SOS help, now.', orole: 'SOS help, now.', family: 'gold', layer: 'outer', rot: 22.5, Icon: ShieldIcon }, // prettier-ignore
  { key: 'solvers', href: '/coming-soon/solvers', t1: 'Solvers', role: 'Experts & innovators.', orole: 'Experts & innovators.', family: 'teal', layer: 'outer', rot: 67.5, Icon: SparklesIcon }, // prettier-ignore
  { key: 'funding', href: '/funding', t1: 'Pledge', t2: 'Funding', role: 'Back proven solutions.', orole: 'Back proven solutions.', family: 'terracotta', layer: 'outer', rot: 112.5, Icon: HandCoinsIcon }, // prettier-ignore
  { key: 'missions', href: '/coming-soon/missions', t1: 'Missions', role: 'Campaigns at scale.', orole: 'Campaigns at scale.', family: 'terracotta', layer: 'outer', rot: 157.5, Icon: FlameIcon }, // prettier-ignore
  { key: 'mentor', href: '/be-a-seva-mentor', t1: 'SevaMentor', role: 'Guides for growth.', orole: 'Guides for growth.', family: 'indigo', layer: 'outer', rot: 202.5, Icon: CompassIcon }, // prettier-ignore
  { key: 'yatra', href: '/seva-yatra', t1: 'Seva Yatra', role: 'Journeys with purpose.', orole: 'Journeys with purpose.', family: 'rose', layer: 'outer', rot: 247.5, Icon: RouteIcon }, // prettier-ignore
  { key: 'bazaar', href: '/coming-soon/sahayog-bazaar', t1: 'Sahayog', t2: 'Bazaar', role: 'Community commerce.', orole: 'Community commerce.', family: 'green', layer: 'outer', rot: 292.5, Icon: BagIcon }, // prettier-ignore
  { key: 'stories', href: '/coming-soon/stories', t1: 'Impact', t2: 'Stories', role: 'What worked & why.', orole: 'What worked & why.', family: 'stone', layer: 'outer', rot: 337.5, Icon: BookIcon }, // prettier-ignore
];

// Wheel order (by angle) — used by the mobile tile grid so families group.
export const MANDALA_PETALS: MandalaPetal[] = [...INNER_PETALS, ...OUTER_PETALS].sort(
  (a, b) => a.rot - b.rot,
);

// Static per-family tile classes — full literals so Tailwind's JIT keeps them.
const FAMILY_TILE_CLASS: Record<FamilyKey, string> = {
  saffron: 'bg-[#FADFC0] border-[#E08A3C]',
  gold: 'bg-[#F6E6C4] border-[#DFA94F]',
  teal: 'bg-[#CBE4E0] border-[#66ABA3]',
  terracotta: 'bg-[#F5DCD1] border-[#D68C71]',
  sky: 'bg-[#D7E5F1] border-[#7FA8CB]',
  indigo: 'bg-[#DADCEF] border-[#8A93C6]',
  rose: 'bg-[#F3DBE3] border-[#CE8FA6]',
  green: 'bg-[#DDE6CF] border-[#9DB07C]',
  stone: 'bg-[#E7E2D8] border-[#AAA394]',
};

// ── Geometry ────────────────────────────────────────────────────────────
// Centre (420,420). Inner bulbs r63 @ R185 (≈16px gaps); outer bulbs r56 @
// R318, offset 22.5° so their tips (~260 from centre) nestle into the inner
// layer's gaps — the classic layered-rangoli seat.
const CX = 420;
const CY = 420;
const INNER_R = 185;
const INNER_BULB = 63;
const OUTER_R = 318;
const OUTER_BULB = 56;
const DEG = Math.PI / 180;

// Teardrop petal in local coords (tip toward the hub), proportions taken from
// the shipped SolverMandala petal (bulb 76 @ 220) and scaled by bulb size.
function petalPath(r: number, R: number): string {
  const s = r / 76;
  const tipY = -(R - 78 * s);
  const c1y = tipY - 32 * s;
  const c2y = -(R - 34 * s);
  const c1x = 17 * s;
  return `M 0 ${tipY} C ${-c1x} ${c1y} ${-r} ${c2y} ${-r} ${-R} A ${r} ${r} 0 1 1 ${r} ${-R} C ${r} ${c2y} ${c1x} ${c1y} 0 ${tipY} Z`;
}

// Concentric inner petal (~0.62 of the bulb) — the soft layered core.
function innerPetalPath(r: number, R: number): string {
  const s = r / 76;
  const ri = 47 * s;
  const tipY = -(R - 49 * s);
  const c1y = tipY - 20 * s;
  const c2y = -(R - 21 * s);
  const c1x = 10.5 * s;
  return `M 0 ${tipY} C ${-c1x} ${c1y} ${-ri} ${c2y} ${-ri} ${-R} A ${ri} ${ri} 0 1 1 ${ri} ${-R} C ${ri} ${c2y} ${c1x} ${c1y} 0 ${tipY} Z`;
}

const INNER_PETAL_D = petalPath(INNER_BULB, INNER_R);
const INNER_CORE_D = innerPetalPath(INNER_BULB, INNER_R);
const OUTER_PETAL_D = petalPath(OUTER_BULB, OUTER_R);
const OUTER_CORE_D = innerPetalPath(OUTER_BULB, OUTER_R);

function pointAt(rot: number, r: number): [number, number] {
  return [CX + Math.sin(rot * DEG) * r, CY - Math.cos(rot * DEG) * r];
}

const STATS = ['16 modules on the wheel', '17 stakeholder types', 'One shared loop'];

// Standalone 24×24 icon for HTML contexts (mobile tiles, module guide).
export function petalIcon(p: MandalaPetal, size = 24) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke={FAMILY_PALETTE[p.family].ink}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <p.Icon />
    </svg>
  );
}

export function FeatureMandala({
  locale,
  headingLevel = 'h2',
}: {
  locale: string;
  /** 'h1' when the mandala IS the page hero (e.g. /explore); 'h2' as a section. */
  headingLevel?: 'h1' | 'h2';
}) {
  // Native <a> hrefs — locale-prefixed the same way the app's canonicals are
  // (default locale unprefixed). Keeps the whole graphic JS-free.
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const Heading = headingLevel;

  return (
    <section className="bg-surface-sunken" aria-labelledby="feature-mandala-heading">
      <div className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6 sm:py-16 lg:px-8">
        <p className="text-terracotta-700 text-xs font-semibold uppercase tracking-[0.14em]">
          Explore SevaPremi
        </p>
        <Heading
          id="feature-mandala-heading"
          className="font-display text-title sm:text-title-lg text-ink mt-3 text-balance font-bold tracking-tight"
        >
          One mandala, the whole platform
          <span className="text-terracotta-700">.</span>
        </Heading>
        <p className="text-body text-ink-muted mx-auto mt-2.5 max-w-xl">
          It starts with people — SevaPremi Members — and flows through problems, solutions and
          action to proven impact. Colours group the families; tap any petal to step in.
        </p>

        {/* SVG mandala on ≥md (capped at 700px) — below md the 16-petal artwork
            scales its text under a readable size, so a legible tile grid
            replaces it on mobile + small tablets. */}
        <div className="mt-8">
          <svg
            viewBox="0 0 840 840"
            className="mx-auto hidden w-full max-w-[700px] font-sans md:block"
            role="group"
            aria-label="Sixteen SevaPremi modules as a two-layer rangoli around the SevaPremi hub — inner petals: SevaPremi Members, Problem Directory, Solution Blueprints, Action Circles, CoCreation Hubs, SevaSaathi Fellowship, Sneh Milan and Samaj Vikas; outer petals: Crisis Response, Solvers, Pledge Funding, Missions, SevaMentor, Seva Yatra, Sahayog Bazaar and Impact Stories."
          >
            <defs>
              <filter id="fm-disc-shadow" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow
                  dx="0"
                  dy="2"
                  stdDeviation="6"
                  floodColor="#14181F"
                  floodOpacity="0.12"
                />
              </filter>
              {/* One soft gradient per family per layer, in petal-local coords:
                  lighter at the bulb (outer), full pastel toward the tip. */}
              {(Object.keys(FAMILY_PALETTE) as FamilyKey[]).map((f) => (
                <linearGradient
                  key={`gi-${f}`}
                  id={`fm-gi-${f}`}
                  gradientUnits="userSpaceOnUse"
                  x1="0"
                  y1={-(INNER_R + INNER_BULB)}
                  x2="0"
                  y2={-(INNER_R - INNER_BULB - 15)}
                >
                  <stop offset="0" stopColor={FAMILY_PALETTE[f].light} />
                  <stop offset="1" stopColor={FAMILY_PALETTE[f].fill} />
                </linearGradient>
              ))}
              {(Object.keys(FAMILY_PALETTE) as FamilyKey[]).map((f) => (
                <linearGradient
                  key={`go-${f}`}
                  id={`fm-go-${f}`}
                  gradientUnits="userSpaceOnUse"
                  x1="0"
                  y1={-(OUTER_R + OUTER_BULB)}
                  x2="0"
                  y2={-(OUTER_R - OUTER_BULB - 13)}
                >
                  <stop offset="0" stopColor={FAMILY_PALETTE[f].light} />
                  <stop offset="1" stopColor={FAMILY_PALETTE[f].fill} />
                </linearGradient>
              ))}
            </defs>

            {/* dotted outer ring */}
            <circle
              cx={CX}
              cy={CY}
              r={392}
              fill="none"
              stroke="#C9BFA8"
              strokeOpacity={0.7}
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray="0.1 13"
            />

            {/* rangoli dot pairs — on the inner-petal bisectors, outside the outer layer */}
            {INNER_PETALS.map((p) => {
              const [d1x, d1y] = pointAt(p.rot, 362);
              const [d2x, d2y] = pointAt(p.rot, 378);
              return (
                <g key={`dot-${p.key}`} fill="#C9BFA8">
                  <circle cx={d1x} cy={d1y} r={3} fillOpacity={0.85} />
                  <circle cx={d2x} cy={d2y} r={1.8} fillOpacity={0.6} />
                </g>
              );
            })}

            {/* radial connectors: hub halo → each inner petal tip */}
            {INNER_PETALS.map((p) => {
              const [x1, y1] = pointAt(p.rot, 96);
              const [x2, y2] = pointAt(p.rot, 116);
              return (
                <line
                  key={`ray-${p.key}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#14181F"
                  strokeOpacity={0.12}
                  strokeWidth={1}
                />
              );
            })}

            {/* outer layer first (petals sit visually behind the inner layer tips) */}
            {OUTER_PETALS.map((p) => {
              const pal = FAMILY_PALETTE[p.family];
              const [cx, cy] = pointAt(p.rot, OUTER_R);
              return (
                <a
                  key={p.key}
                  href={`${prefix}${p.href}`}
                  aria-label={`${p.t1}${p.t2 ? ` ${p.t2}` : ''} — ${p.role}`}
                  className="group"
                >
                  {/* hover/focus feedback dims the petal SHAPES only — never the
                      text, which must hold ≥4.5:1 exactly when focused. */}
                  <g
                    transform={`translate(${CX} ${CY}) rotate(${p.rot})`}
                    className="transition-opacity group-hover:opacity-75 group-focus-visible:opacity-75"
                  >
                    <path
                      d={OUTER_PETAL_D}
                      fill={`url(#fm-go-${p.family})`}
                      stroke={pal.stroke}
                      strokeOpacity={0.55}
                      strokeWidth={1.4}
                    />
                    <path
                      d={OUTER_CORE_D}
                      fill="#FFFFFF"
                      fillOpacity={0.4}
                      stroke={pal.stroke}
                      strokeOpacity={0.3}
                      strokeWidth={1}
                    />
                  </g>
                  <g
                    transform={`translate(${cx - 11.4} ${cy - 47.4}) scale(0.95)`}
                    fill="none"
                    stroke={pal.ink}
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <p.Icon />
                  </g>
                  {p.t2 ? (
                    <>
                      <text
                        x={cx}
                        y={cy - 2}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="#14181F"
                      >
                        {p.t1}
                      </text>
                      <text
                        x={cx}
                        y={cy + 11}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="700"
                        fill="#14181F"
                      >
                        {p.t2}
                      </text>
                    </>
                  ) : (
                    <text
                      x={cx}
                      y={cy + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#14181F"
                    >
                      {p.t1}
                    </text>
                  )}
                  <text x={cx} y={cy + 25} textAnchor="middle" fontSize="8.5" fill="#5B5D66">
                    {p.orole}
                  </text>
                </a>
              );
            })}

            {/* inner layer — the core loop */}
            {INNER_PETALS.map((p) => {
              const pal = FAMILY_PALETTE[p.family];
              const [cx, cy] = pointAt(p.rot, INNER_R);
              return (
                <a
                  key={p.key}
                  href={`${prefix}${p.href}`}
                  aria-label={`${p.t1}${p.t2 ? ` ${p.t2}` : ''} — ${p.role}`}
                  className="group"
                >
                  <g
                    transform={`translate(${CX} ${CY}) rotate(${p.rot})`}
                    className="transition-opacity group-hover:opacity-75 group-focus-visible:opacity-75"
                  >
                    <path
                      d={INNER_PETAL_D}
                      fill={`url(#fm-gi-${p.family})`}
                      stroke={pal.stroke}
                      strokeOpacity={0.6}
                      strokeWidth={1.5}
                    />
                    <path
                      d={INNER_CORE_D}
                      fill="#FFFFFF"
                      fillOpacity={0.42}
                      stroke={pal.stroke}
                      strokeOpacity={0.3}
                      strokeWidth={1}
                    />
                  </g>
                  <g
                    transform={`translate(${cx - 13.2} ${cy - 57.2}) scale(1.1)`}
                    fill="none"
                    stroke={pal.ink}
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <p.Icon />
                  </g>
                  {p.t2 ? (
                    <>
                      <text
                        x={cx}
                        y={cy - 6}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill="#14181F"
                      >
                        {p.t1}
                      </text>
                      <text
                        x={cx}
                        y={cy + 7}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill="#14181F"
                      >
                        {p.t2}
                      </text>
                    </>
                  ) : (
                    <text
                      x={cx}
                      y={cy + 1}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="700"
                      fill="#14181F"
                    >
                      {p.t1}
                    </text>
                  )}
                  <line
                    x1={cx - 13}
                    y1={cy + 15}
                    x2={cx + 13}
                    y2={cy + 15}
                    stroke={pal.stroke}
                    strokeOpacity={0.85}
                    strokeWidth={1.3}
                  />
                  <text x={cx} y={cy + 27} textAnchor="middle" fontSize="9" fill="#5B5D66">
                    {p.r1}
                  </text>
                  <text x={cx} y={cy + 37} textAnchor="middle" fontSize="9" fill="#5B5D66">
                    {p.r2}
                  </text>
                </a>
              );
            })}

            {/* centre: shadowed white disc + hairline seal + saffron halo + brand logo */}
            <circle cx={CX} cy={CY} r="80" fill="#FFFFFF" filter="url(#fm-disc-shadow)" />
            <circle
              cx={CX}
              cy={CY}
              r="73"
              fill="none"
              stroke="#1E2A5E"
              strokeOpacity={0.14}
              strokeWidth={1}
            />
            <circle
              cx={CX}
              cy={CY}
              r="88"
              fill="none"
              stroke="#E37633"
              strokeOpacity={0.5}
              strokeWidth={1.5}
            />
            <image
              href="/brand/sevapremi-logo.png"
              x={CX - 60}
              y={CY - 28}
              width="120"
              height="36"
              preserveAspectRatio="xMidYMid meet"
            />
            <text
              x={CX}
              y={CY + 26}
              textAnchor="middle"
              fill="#1E2A5E"
              fontSize="9.5"
              fontWeight="600"
            >
              From Problems to
            </text>
            <text
              x={CX}
              y={CY + 39}
              textAnchor="middle"
              fill="#1E2A5E"
              fontSize="9.5"
              fontWeight="600"
            >
              Proven Solutions.
            </text>
          </svg>

          {/* Mobile + small tablets: sixteen readable tile-links in wheel order
              (families group); two columns to keep labels comfortably large. */}
          <ul className="grid grid-cols-2 gap-2.5 text-left sm:grid-cols-3 md:hidden" role="list">
            {MANDALA_PETALS.map((p) => (
              <li key={p.key}>
                <a
                  href={`${prefix}${p.href}`}
                  className={`block h-full min-h-[44px] rounded-2xl border p-3 ${FAMILY_TILE_CLASS[p.family]}`}
                >
                  {petalIcon(p, 22)}
                  <p className="text-ink mt-2 text-sm font-bold leading-tight">
                    {p.t1}
                    {p.t2 ? ` ${p.t2}` : ''}
                  </p>
                  <p className="text-ink-muted mt-1 text-xs leading-snug">{p.role}</p>
                </a>
              </li>
            ))}
          </ul>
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

        <p className="text-ink-muted mx-auto mt-5 max-w-lg text-sm italic">
          Like a rangoli, the same pattern is drawn in every place — every module is explained
          below, with real examples to explore.
        </p>
      </div>
    </section>
  );
}
