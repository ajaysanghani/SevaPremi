import type { ReactNode } from 'react';
import { Link } from '@/i18n/routing';
import { buttonVariants } from '@sevapremi/ui';
import { STAKEHOLDERS } from '@/app/[locale]/stakeholders/content';
import {
  MANDALA_PETALS,
  petalIcon,
  type FamilyKey,
  type MandalaPetal,
} from '../../_components/FeatureMandala';
import type { ExampleLink, ExploreExamples } from '@/lib/explore-examples';
import { LocalityExplainer } from './LocalityExplainer';

/**
 * The Module Guide v3 (P4.14) — the complete text map of the platform, in the
 * same family order and colours as the mandala's wheel: nine groups, twenty
 * module cards, each with a 2–3 sentence intro, its overview + listing links
 * and a real example page fetched at ISR time. The Stakeholders card lists
 * all seventeen one-pager types as chip links. Server Component, no client JS.
 */

// Tinted icon-chip classes per family — full literals so Tailwind keeps them.
const FAMILY_CHIP_CLASS: Record<FamilyKey, string> = {
  saffron: 'bg-[#FADFC0]',
  gold: 'bg-[#F6E6C4]',
  teal: 'bg-[#CBE4E0]',
  terracotta: 'bg-[#F5DCD1]',
  sky: 'bg-[#D7E5F1]',
  indigo: 'bg-[#DADCEF]',
  rose: 'bg-[#F3DBE3]',
  green: 'bg-[#DDE6CF]',
  stone: 'bg-[#E7E2D8]',
};

// Numbered group badge — family tint + a text-safe ink (every pair >=4.5:1;
// terracotta and rose are darkened vs the petal inks, which only clear the
// 3:1 graphics floor).
const FAMILY_BADGE_CLASS: Record<FamilyKey, string> = {
  saffron: 'bg-[#FADFC0] text-[#8F4E10]',
  gold: 'bg-[#F6E6C4] text-[#8A5E1E]',
  teal: 'bg-[#CBE4E0] text-[#22645C]',
  terracotta: 'bg-[#F5DCD1] text-[#944226]',
  sky: 'bg-[#D7E5F1] text-[#33628A]',
  indigo: 'bg-[#DADCEF] text-[#3D4585]',
  rose: 'bg-[#F3DBE3] text-[#914360]',
  green: 'bg-[#DDE6CF] text-[#54613C]',
  stone: 'bg-[#E7E2D8] text-[#5F5A4E]',
};

// Ink-only lookup for the non-petal card icons (same text-safe values).
const FAMILY_INK: Record<FamilyKey, string> = {
  saffron: '#8F4E10',
  gold: '#8A5E1E',
  teal: '#22645C',
  terracotta: '#944226',
  sky: '#33628A',
  indigo: '#3D4585',
  rose: '#914360',
  green: '#54613C',
  stone: '#5F5A4E',
};

// Icons for guide modules that are not mandala petals — same bare-path
// convention as the petal icons.
const NON_PETAL_ICON_PATHS: Record<string, string> = {
  // Stakeholders — a front door (each one-pager is a tailored way in).
  stakeholders: 'M6 21V5c0-1.1.9-2 2-2h8c1.1 0 2 .9 2 2v16M3.5 21h17M14.2 12.2v.01',
  // Categories & Tags — a tag.
  categories: 'M3.5 12.2V5c0-.8.7-1.5 1.5-1.5h7.2L21 12.3l-8.7 8.7-8.8-8.8zM8 8h.01',
  // Solution Blueprints — layered playbook sheets.
  blueprints: 'M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5',
};

function nonPetalIcon(modKey: string, family: FamilyKey, size = 22) {
  const d = NON_PETAL_ICON_PATHS[modKey];
  if (!d) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke={FAMILY_INK[family]}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

const PETAL_BY_KEY = new Map<string, MandalaPetal>(MANDALA_PETALS.map((p) => [p.key, p]));

export type GuideModule = {
  key: string;
  /** Petal key for icon + tint; falls back to the group family when absent. */
  petalKey?: string;
  name: string;
  role: string;
  href: string; // canonical page — used for the JSON-LD ItemList
  desc: string;
  links: Array<{ label: string; href: string }>;
  examples?: Array<{ prefix: string; exampleKey: keyof ExploreExamples }>;
  /** Render the 17 stakeholder one-pager chips inside this card. */
  stakeholderChips?: boolean;
  /** Single-module groups render one full-width feature card. */
  wide?: boolean;
};

export type GuideGroup = {
  key: string;
  family: FamilyKey;
  title: string;
  blurb: string;
  modules: GuideModule[];
};

// Wheel order: Community → Problems → Solutions → Action → Replication →
// Growth → Belonging → Programs & commerce → Impact.
export const EXPLORE_GROUPS: GuideGroup[] = [
  {
    key: 'community',
    family: 'saffron',
    title: 'Community — the people',
    blurb:
      'Everything on SevaPremi starts with who shows up. Meet the members, find the front door made for your role, and see what is happening in your own locality.',
    modules: [
      {
        key: 'members',
        petalKey: 'members',
        name: 'SevaPremi Members',
        role: 'The people powering every solution.',
        href: '/members',
        desc: 'The heart of the platform: citizens, leaders, experts and volunteers with public profiles, interests and localities. Follow people, build your solver identity, and find collaborators near you.',
        links: [
          { label: 'Browse members', href: '/members' },
          { label: 'Why join SevaPremi', href: '/be-a-sevapremi' },
        ],
      },
      {
        key: 'stakeholders',
        name: 'Stakeholders',
        role: 'A tailored front door for every kind of participant.',
        href: '/stakeholders',
        desc: 'Seventeen one-pagers that explain exactly how each kind of stakeholder plugs in — what you gain, how you take part, and a personalised way to say hello.',
        links: [{ label: 'All stakeholders', href: '/stakeholders' }],
        stakeholderChips: true,
      },
      {
        key: 'localities',
        name: 'Localities',
        role: 'Every place has its own page.',
        href: '/localities',
        desc: 'Browse India place by place — from metros and wards to villages and temple towns. Each locality collects its problems, events, people and stories in one hub.',
        links: [{ label: 'Browse localities', href: '/localities' }],
      },
    ],
  },
  {
    key: 'problems',
    family: 'gold',
    title: 'Problems — where change starts',
    blurb:
      'A problem seen clearly is a problem half-solved. Report what is broken around you, verify what neighbours report, and give every issue a public page that cannot be ignored.',
    modules: [
      {
        key: 'problem-directory',
        petalKey: 'problems',
        name: 'Problem Directory',
        role: 'Report & verify local problems.',
        href: '/problems',
        desc: 'Citizens report civic issues, neighbours verify them, and each problem becomes a public page that solvers, NGOs and officials can act on. Severity and verification decide what surfaces first.',
        links: [
          { label: 'Browse all problems', href: '/problems' },
          { label: 'Report a problem', href: '/problems/new' },
        ],
        examples: [{ prefix: 'Example problem', exampleKey: 'problem' }],
      },
      {
        key: 'categories',
        name: 'Categories & Tags',
        role: 'The taxonomy that organises everything.',
        href: '/categories',
        desc: 'Fourteen top-level categories — water, waste, health, education and more — plus community tags, so every problem, solution and story lands where people can find it.',
        links: [
          { label: 'Browse categories', href: '/categories' },
          { label: 'Browse tags', href: '/tags' },
        ],
      },
      {
        key: 'crisis',
        petalKey: 'crisis',
        name: 'Crisis Response',
        role: 'SOS help, now.',
        href: '/crisis',
        desc: 'The always-on safety net. When a flood, accident or emergency hits, crisis pages coordinate verified help, resources and updates — pinned to the top of every navigation.',
        links: [{ label: 'Crisis centre', href: '/crisis' }],
      },
    ],
  },
  {
    key: 'solutions',
    family: 'teal',
    title: 'Solutions — the blueprints',
    blurb:
      'Nobody should solve from scratch what another community has already cracked. Browse verified blueprints, meet the experts behind them, and adopt what is proven for your kind of place.',
    modules: [
      {
        key: 'marketplace',
        petalKey: 'blueprints',
        name: 'Solution Marketplace',
        role: 'Proven, replicable solutions.',
        href: '/solution-marketplace',
        desc: 'The storefront of what already works: curated collections of verified blueprints, ready to adopt with expert guidance. Blueprints are matched by settlement type — proven in one temple town or hill village, ready for the next.',
        links: [
          { label: 'Solution Marketplace', href: '/solution-marketplace' },
          { label: 'Collections', href: '/solution-marketplace/collections' },
        ],
        examples: [{ prefix: 'Example blueprint', exampleKey: 'blueprint' }],
      },
      {
        key: 'blueprints',
        name: 'Solution Blueprints',
        role: 'Step-by-step playbooks.',
        href: '/solution-blueprints',
        desc: 'Each blueprint is a step-by-step playbook — costs, timelines, pitfalls — screened by AI and verified by experts, so the next community starts from proof instead of scratch.',
        links: [{ label: 'All blueprints', href: '/solution-blueprints' }],
      },
      {
        key: 'solvers',
        petalKey: 'solvers',
        name: 'Solvers — Experts & Innovators',
        role: 'The people behind the solutions.',
        href: '/solvers',
        desc: 'The directory of everyone who resolves problems — solution experts, grassroots innovators, NGOs, startups and more — with verified credentials and listed specialities.',
        links: [
          { label: 'Solvers directory', href: '/solvers' },
          { label: 'Solution experts', href: '/solution-experts' },
          { label: 'Innovators', href: '/solution-innovators' },
        ],
      },
    ],
  },
  {
    key: 'action',
    family: 'terracotta',
    title: 'Action — getting it done',
    blurb:
      'Ideas become impact through small, accountable teams. Circles execute on the ground, missions bundle them into campaigns, and pledges back the work — all tracked in the open.',
    modules: [
      {
        key: 'circles',
        petalKey: 'circles',
        name: 'Action Circles',
        role: 'Teams that act on the ground.',
        href: '/action-circles',
        desc: 'Small teams — up to three SevaLeaders plus members — that take a solution from plan to reality, with subprojects, milestones and budgets tracked in the open. Each circle anchors to a precise locality on the 9-layer ladder — the ward, village or suburb where the work happens.',
        links: [{ label: 'Browse Action Circles', href: '/action-circles' }],
        examples: [{ prefix: 'Example circle', exampleKey: 'circle' }],
      },
      {
        key: 'missions',
        petalKey: 'missions',
        name: 'Missions',
        role: 'Campaigns at scale.',
        href: '/missions',
        desc: 'Larger campaigns that bundle many circles and volunteers behind one goal — a plastic-free neighbourhood, a fully-enrolled school — with public progress.',
        links: [{ label: 'Browse missions', href: '/missions' }],
        examples: [{ prefix: 'Example mission', exampleKey: 'mission' }],
      },
      {
        key: 'funding',
        petalKey: 'funding',
        name: 'Pledge Funding',
        role: 'Back proven solutions.',
        href: '/funding',
        desc: 'Pledge support to solutions and circles you believe in. SevaPremi never holds donated funds — donors give directly to the NGO or project, and the platform records the referral.',
        links: [{ label: 'Pledge funding', href: '/funding' }],
      },
    ],
  },
  {
    key: 'replication',
    family: 'sky',
    title: 'Replication — scale it everywhere',
    blurb:
      'One solution, many places. CoCreation Hubs let any campus, company or community run the SevaPremi loop themselves — with shared blueprints, mentors and technology from day one.',
    modules: [
      {
        key: 'hubs',
        petalKey: 'hubs',
        wide: true,
        name: 'Seva CoCreation Hubs',
        role: 'Campus & community chapters.',
        href: '/cocreation-hub',
        desc: 'Your college, company or community runs its own SevaPremi chapter: 10–15 people and one Circle, plugged into shared blueprints, mentors and technology from day one.',
        links: [
          { label: 'About CoCreation Hubs', href: '/cocreation-hub' },
          { label: 'Apply to start one', href: '/cocreation-hub#apply' },
        ],
      },
    ],
  },
  {
    key: 'growth',
    family: 'indigo',
    title: 'Growth — people development',
    blurb:
      'Changemakers are made, not found. A mentored fellowship for those ready to serve a season, and a mentor bench for those ready to guide them.',
    modules: [
      {
        key: 'fellowship',
        petalKey: 'fellowship',
        name: 'SevaSaathi Fellowship',
        role: 'Grow as a changemaker.',
        href: '/be-a-sevapremi-saathi',
        desc: 'A mentored season of service — learn by running real projects, earn verified certificates, and climb the Saathi ladder from first hours to seasoned leader.',
        links: [
          { label: 'The Saathi Fellowship', href: '/be-a-sevapremi-saathi' },
          { label: 'Saathi program', href: '/saathi' },
        ],
      },
      {
        key: 'mentor',
        petalKey: 'mentor',
        name: 'SevaMentor',
        role: 'Guides for growth.',
        href: '/be-a-seva-mentor',
        desc: 'Experienced professionals who give a few hours a month to guide fellows, circles and hubs — sharing judgement, networks and encouragement where it matters most.',
        links: [{ label: 'Become a SevaMentor', href: '/be-a-seva-mentor' }],
      },
    ],
  },
  {
    key: 'belonging',
    family: 'rose',
    title: 'Belonging — gather & celebrate',
    blurb:
      'An online network becomes a real community when people meet. Gatherings build the bonds; journeys with purpose deepen them.',
    modules: [
      {
        key: 'snehmilan',
        petalKey: 'snehmilan',
        name: 'Sneh Milan',
        role: 'Gatherings that build bonds.',
        href: '/sneh-milan',
        desc: 'In-person gatherings — meetups, celebrations, circle formats — that turn followers into friends and friends into collaborators.',
        links: [{ label: 'Upcoming gatherings', href: '/sneh-milan' }],
        examples: [{ prefix: 'Next gathering', exampleKey: 'event' }],
      },
      {
        key: 'yatra',
        petalKey: 'yatra',
        name: 'Seva Yatra',
        role: 'Journeys with purpose.',
        href: '/seva-yatra',
        desc: 'Travel that serves — purpose-driven journeys to communities and causes across India, combining seva, learning and connection.',
        links: [{ label: 'Explore Seva Yatras', href: '/seva-yatra' }],
      },
    ],
  },
  {
    key: 'programs',
    family: 'green',
    title: 'Programs & commerce — sustain the work',
    blurb:
      'Lasting change needs steady rails. Ongoing development programs keep localities improving, and community commerce keeps money where the work happens.',
    modules: [
      {
        key: 'samajvikas',
        petalKey: 'samajvikas',
        name: 'Samaj Vikas',
        role: 'Community uplift programs.',
        href: '/samaj-vikas',
        desc: 'Structured community-development programs — health, education, livelihood and environment tracks that localities run as ongoing initiatives, not one-off projects.',
        links: [{ label: 'Programs catalogue', href: '/samaj-vikas' }],
      },
      {
        key: 'bazaar',
        petalKey: 'bazaar',
        name: 'Sahayog Bazaar',
        role: 'Community commerce.',
        href: '/sahayog-bazaar',
        desc: 'Shop from artisans, self-help groups and social enterprises — purchases that put money directly into the communities doing the work.',
        links: [{ label: 'Browse the bazaar', href: '/sahayog-bazaar' }],
      },
    ],
  },
  {
    key: 'impact',
    family: 'stone',
    title: 'Impact — the proof',
    blurb:
      'The loop closes in public. Every outcome — success or failure — becomes a story that feeds trust and sharpens the next blueprint.',
    modules: [
      {
        key: 'stories',
        petalKey: 'stories',
        wide: true,
        name: 'Impact Stories',
        role: 'What worked & why.',
        href: '/stories',
        desc: 'Every solved — or failed — problem ends in a public story. Both feed back into trust and into the blueprints, so the next community starts smarter.',
        links: [
          { label: 'Read impact stories', href: '/stories' },
          { label: 'Inspirations', href: '/inspiration' },
        ],
        examples: [{ prefix: 'Example story', exampleKey: 'story' }],
      },
    ],
  },
];

function truncate(s: string, max = 48): string {
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

function GuideLink({ label, href }: { label: string; href: string }) {
  return (
    <Link
      href={href as never}
      className="text-accent-indigo inline-flex min-h-[44px] items-center text-sm font-medium underline decoration-1 underline-offset-4 hover:text-[rgb(var(--brand-700))] sm:min-h-0"
    >
      {label} →
    </Link>
  );
}

function ExampleRow({ prefix, example }: { prefix: string; example: ExampleLink }) {
  return (
    <p className="text-ink-muted text-sm">
      {prefix}:{' '}
      <Link
        href={example.href as never}
        className="text-ink font-medium underline decoration-1 underline-offset-4 hover:text-[rgb(var(--brand-700))]"
      >
        {truncate(example.title)} →
      </Link>
    </p>
  );
}

// Stakeholder chip labels come from each page's eyebrow ("For NGOs &
// Nonprofits" → "NGOs & Nonprofits") so a new one-pager appears here
// automatically.
function stakeholderLabel(eyebrow: string): string {
  return eyebrow.replace(/^For\s+/i, '');
}

function ModuleCard({
  group,
  mod,
  examples,
}: {
  group: GuideGroup;
  mod: GuideModule;
  examples: ExploreExamples;
}) {
  const petal = mod.petalKey ? PETAL_BY_KEY.get(mod.petalKey) : undefined;
  const family = petal?.family ?? group.family;
  const chipClass = FAMILY_CHIP_CLASS[family];
  const icon: ReactNode = petal ? petalIcon(petal, 22) : nonPetalIcon(mod.key, family, 22);

  return (
    <article
      className={`flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-5 text-left ${
        mod.wide ? 'sm:col-span-2 lg:col-span-3' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`grid size-11 shrink-0 place-items-center rounded-xl ${chipClass}`}
          aria-hidden="true"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h4 className="text-ink text-base font-bold leading-tight">{mod.name}</h4>
          <p className="text-ink-muted text-xs">{mod.role}</p>
        </div>
      </div>
      <p className={`text-ink-muted text-sm leading-relaxed ${mod.wide ? 'max-w-3xl' : ''}`}>
        {mod.desc}
      </p>

      {mod.stakeholderChips && (
        <ul className="flex flex-wrap gap-1.5" role="list">
          {STAKEHOLDERS.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/stakeholders/${s.slug}` as never}
                className="border-border text-ink inline-flex min-h-[44px] items-center rounded-full border bg-white px-3 py-1 text-xs font-medium transition hover:border-[rgb(var(--brand-300))] hover:shadow-sm sm:min-h-0 sm:px-2.5"
              >
                {stakeholderLabel(s.eyebrow)}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex flex-col gap-1.5 pt-1">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {mod.links.map((l) => (
            <GuideLink key={l.href} label={l.label} href={l.href} />
          ))}
        </div>
        {(mod.examples ?? []).map((e) => {
          const ex = examples[e.exampleKey];
          return ex ? <ExampleRow key={e.exampleKey} prefix={e.prefix} example={ex} /> : null;
        })}
      </div>
    </article>
  );
}

export function ModuleGuide({ examples }: { examples: ExploreExamples }) {
  return (
    <section className="bg-white" aria-labelledby="module-guide-heading">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-terracotta-700 text-xs font-semibold uppercase tracking-[0.14em]">
            The module guide
          </p>
          <h2
            id="module-guide-heading"
            className="font-display text-title sm:text-title-lg text-ink mt-3 text-balance font-bold tracking-tight"
          >
            Every module, in order
            <span className="text-terracotta-700">.</span>
          </h2>
          <p className="text-ink-muted mx-auto mt-2 max-w-xl text-sm">
            The same families and colours as the mandala — from the people, through problems,
            solutions and action, to proof. With a real page from each module where one exists.
          </p>
        </div>

        <div className="flex flex-col gap-10">
          {EXPLORE_GROUPS.map((g, i) => (
            <div key={g.key}>
              {/* Consistent group header: dot + title on one line, then the
                  two-line brief — visible at every breakpoint. */}
              <div className="mb-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums ${FAMILY_BADGE_CLASS[g.family]}`}
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <h3 className="text-ink text-lg font-bold tracking-tight">{g.title}</h3>
                </div>
                <p className="text-ink-muted mt-1.5 max-w-2xl pl-[38px] text-sm leading-relaxed">
                  {g.blurb}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {g.modules.map((m) =>
                  // Localities renders the full-width explainer panel; its
                  // EXPLORE_GROUPS entry stays for the JSON-LD ItemList, but
                  // its desc/links fields are NOT rendered — edit
                  // LocalityExplainer.tsx instead.
                  m.key === 'localities' ? (
                    <LocalityExplainer key={m.key} />
                  ) : (
                    <ModuleCard key={m.key} group={g} mod={m} examples={examples} />
                  ),
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Closing band — the page opened on khadi with the mandala; it ends
            on khadi with the two lightest-commitment ways in. */}
        <div className="bg-surface-sunken mt-14 rounded-3xl px-6 py-10 text-center">
          <p className="text-terracotta-700 text-xs font-semibold uppercase tracking-[0.14em]">
            Start anywhere
          </p>
          <h3 className="font-display text-ink mt-2 text-xl font-bold tracking-tight sm:text-2xl">
            The loop connects it all.
          </h3>
          <p className="text-ink-muted mx-auto mt-2 max-w-xl text-sm leading-relaxed">
            Report one problem in your ward, adopt one blueprint — or bring the whole platform to
            your campus or community. Every entry point feeds the same loop.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={'/problems/new' as never}
              className={buttonVariants({ variant: 'solid', tone: 'primary', size: 'lg' })}
            >
              Report a problem
            </Link>
            <Link
              href={'/cocreation-hub' as never}
              className="text-ink-muted flex min-h-[44px] items-center text-sm font-medium underline decoration-1 underline-offset-4 hover:text-[rgb(var(--brand-700))]"
            >
              Start a CoCreation Hub
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
