import { Link } from '@/i18n/routing';
import {
  ARCHETYPES,
  LOCATION_TYPES,
  SETTLEMENT_SCALE_RANGES,
  type Archetype,
  type LocationType,
  type SettlementScale,
} from '@sevapremi/validators';

/**
 * "Localities, explained" (P4.14 v4) — the full-width feature panel inside the
 * Community group. SevaPremi locates every page twice, and this panel teaches
 * both axes side by side:
 *
 *   WHERE is it   — the 9-layer ladder (ADR 016): Country → State → Division →
 *                   District → Taluka → Block → Local Body → Settlement →
 *                   Subdivision. Action Circles + problems anchor to the
 *                   innermost layers, where the work actually happens.
 *   WHAT KIND     — settlement types derived from layer × population
 *                   (`settlementScale`), plus the 15 archetypes. Blueprints
 *                   match by type: proven in one Temple Town, ready for the
 *                   next.
 *
 * All labels are pulled from `@sevapremi/validators` (the same enums the DB
 * checks), so a taxonomy rename shows up here automatically. Server
 * Component, no client JS.
 */

// The 9 rungs of the ladder, with each grouped class's member layers listed
// on its rung. Labels come from LOCATION_TYPES so this can't drift from the
// canonical taxonomy; the *structure* (which rungs exist) is ADR 016's rank
// spine and changes only with an ADR.
type Rung = {
  n: number;
  title: string;
  layers?: LocationType[]; // members listed on the rung (labels resolved)
  klass: 'admin' | 'local_body' | 'settlement' | 'subdivision';
  note?: string;
};

const label = (t: LocationType) => LOCATION_TYPES[t].label;

const RUNGS: Rung[] = [
  { n: 1, title: label('country'), klass: 'admin' },
  { n: 2, title: `${label('state')} / ${label('union_territory')}`, klass: 'admin' },
  { n: 3, title: label('division'), klass: 'admin' },
  { n: 4, title: label('district'), klass: 'admin' },
  { n: 5, title: label('subdistrict'), klass: 'admin' },
  { n: 6, title: label('block'), klass: 'admin' },
  {
    n: 7,
    title: 'Local Body',
    layers: ['municipal_corporation', 'municipality', 'nagar_panchayat', 'gram_panchayat'],
    klass: 'local_body',
  },
  {
    n: 8,
    title: 'Settlement',
    layers: ['metro_city', 'city', 'town', 'village'],
    klass: 'settlement',
    note: 'where people say they live',
  },
  {
    n: 9,
    title: 'Subdivision',
    layers: ['suburb', 'ward', 'locality', 'hamlet'],
    klass: 'subdivision',
    note: 'inside a settlement — where circles act',
  },
];

// Class → tint literals (Tailwind JIT needs full strings).
const KLASS_BADGE: Record<Rung['klass'], { chip: string; label: string }> = {
  admin: { chip: 'bg-[#E7E2D8] text-[#5F5A4E]', label: 'Administrative' },
  local_body: { chip: 'bg-[#DADCEF] text-[#3D4585]', label: 'Local Body' },
  settlement: { chip: 'bg-[#FADFC0] text-[#8F4E10]', label: 'Settlement' },
  subdivision: { chip: 'bg-[#CBE4E0] text-[#22645C]', label: 'Subdivision' },
};

// Settlement scale is derived from population alone — `settlementScale(layer,
// band)` in @sevapremi/validators. Typed against `SettlementScale` on purpose:
// this table used to be loose strings and silently kept showing the old
// vocabulary through a rename. Examples verified against pilot-geographies-v2
// seeds — do not swap in cities without checking the seed.
const SCALE_MAP: Array<{ scale: SettlementScale; example: string }> = [
  { scale: 'Mega City', example: 'Mumbai' },
  { scale: 'Large City', example: 'Bengaluru · Pune' },
  { scale: 'Small City', example: 'Tiruvannamalai · Shillong' },
  { scale: 'Town', example: 'Kohima · Dharamshala' },
  { scale: 'Village', example: 'Auroville · Khonoma' },
];

export function LocalityExplainer() {
  const archetypeEntries = Object.entries(ARCHETYPES) as Array<
    [Archetype, (typeof ARCHETYPES)[Archetype]]
  >;

  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-5 text-left sm:col-span-2 lg:col-span-3">
      <div className="flex items-center gap-3">
        <span
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#FADFC0]"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 24 24"
            width="22"
            height="22"
            fill="none"
            stroke="#8F4E10"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 21s-6.5-5.5-6.5-10.2a6.5 6.5 0 0 1 13 0C18.5 15.5 12 21 12 21zM12 12.8a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z" />
          </svg>
        </span>
        <div className="min-w-0">
          <h4 className="text-ink text-base font-bold leading-tight">Localities</h4>
          <p className="text-ink-muted text-xs">Every place has its own page — located twice.</p>
        </div>
      </div>

      <p className="text-ink-muted mt-3 max-w-3xl text-sm leading-relaxed">
        SevaPremi answers two questions about every place.{' '}
        <strong className="text-ink">Where is it?</strong> — a nine-layer ladder from the country
        down to your ward, so problems and Action Circles anchor to the exact place the work
        happens. <strong className="text-ink">What kind of place is it?</strong> — a settlement type
        derived from the ladder, so a Solution Blueprint proven in one temple town or hill village
        is instantly findable by the next one.
      </p>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* WHERE — the 9-layer ladder */}
        <div>
          <h5 className="text-ink text-sm font-bold uppercase tracking-[0.1em]">
            Where is it?{' '}
            <span className="text-ink-muted font-semibold normal-case tracking-normal">
              — the 9-layer ladder
            </span>
          </h5>
          <ol className="mt-3 flex flex-col gap-1.5" role="list">
            {RUNGS.map((r) => (
              <li key={r.n} className="flex items-start gap-2.5">
                <span className="text-ink-muted w-6 shrink-0 pt-0.5 text-right font-mono text-xs tabular-nums">
                  {r.n}
                </span>
                <span
                  className={`mt-0.5 inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${KLASS_BADGE[r.klass].chip}`}
                >
                  {KLASS_BADGE[r.klass].label}
                </span>
                <span className="min-w-0 text-sm leading-snug">
                  <span className="text-ink font-semibold">{r.title}</span>
                  {r.layers && (
                    <span className="text-ink-muted"> — {r.layers.map(label).join(' · ')}</span>
                  )}
                  {r.note && <span className="text-ink-muted italic"> ({r.note})</span>}
                </span>
              </li>
            ))}
          </ol>
          <p className="text-ink-muted mt-3 text-xs leading-relaxed">
            Layers 1–7 are official units, kept editorially. Layers 8–9 are where members live and
            act — problems and Action Circles anchor to the innermost one you pick.
          </p>
        </div>

        {/* WHAT KIND — settlement types + archetypes */}
        <div>
          <h5 className="text-ink text-sm font-bold uppercase tracking-[0.1em]">
            What kind of place?{' '}
            <span className="text-ink-muted font-semibold normal-case tracking-normal">
              — settlement types
            </span>
          </h5>
          <p className="text-ink-muted mt-2 text-xs leading-relaxed">
            The type is derived from population alone — how many people live there, not what an
            administrator calls it:
          </p>
          <ul className="mt-2 flex flex-col gap-1" role="list">
            {SCALE_MAP.map((m) => (
              <li key={m.scale} className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className="text-ink w-24 shrink-0 font-semibold">{m.scale}</span>
                <span aria-hidden="true" className="text-ink-muted">
                  →
                </span>
                <span className="text-ink">{SETTLEMENT_SCALE_RANGES[m.scale]}</span>
                <span className="text-ink-muted text-xs">e.g. {m.example}</span>
              </li>
            ))}
          </ul>
          <p className="text-ink-muted mt-3 text-xs leading-relaxed">
            On top of scale, every pilot locality carries one of {archetypeEntries.length}{' '}
            archetypes — the personality a blueprint matches against:
          </p>
          <ul className="mt-2 flex flex-wrap gap-1.5" role="list">
            {archetypeEntries.map(([key, def]) => (
              <li
                key={key}
                className="border-border text-ink rounded-full border bg-white px-2.5 py-1 text-xs font-medium"
                title={def.description}
              >
                {def.label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1">
        <Link
          href={'/coming-soon/localities' as never}
          className="text-accent-indigo inline-flex min-h-[44px] items-center text-sm font-medium underline decoration-1 underline-offset-4 hover:text-[rgb(var(--brand-700))] sm:min-h-0"
        >
          Browse localities →
        </Link>
      </div>
    </article>
  );
}
