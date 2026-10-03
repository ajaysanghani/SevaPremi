import {
  LOCALITY_LAYERS,
  LOCALITY_LAYER_RANK,
  type LocalityLayer,
  type ProblemCategory,
} from '@sevapremi/validators';
import catalogueData from './entries.json';
import type { CatalogueEntry, CatalogueFile, CatalogueListItem, CatalogueLocale } from './types';

export { getLayerForLocality, PILOT_LOCALITY_LAYER } from './locality-layer-map';
export type { CatalogueEntry, CatalogueListItem, CatalogueLocale } from './types';

const catalogue = catalogueData as CatalogueFile;

// Narrow → broad, driven by LOCALITY_LAYER_RANK (ADR 016) rather than
// LOCALITY_LAYERS' declaration order.
const LAYERS_BY_RANK = [...LOCALITY_LAYERS].sort(
  (a, b) => LOCALITY_LAYER_RANK[b] - LOCALITY_LAYER_RANK[a],
);

// Adjacent layers: current ± 1 step by breadth rank. Endpoints collapse to
// 2 layers (nearby → [nearby, locality]; country → [zone, country]).
export function adjacentLayers(current: LocalityLayer): LocalityLayer[] {
  const idx = LAYERS_BY_RANK.indexOf(current);
  if (idx === -1) return [current];
  const out: LocalityLayer[] = [];
  if (idx - 1 >= 0) out.push(LAYERS_BY_RANK[idx - 1]!);
  out.push(LAYERS_BY_RANK[idx]!);
  if (idx + 1 < LAYERS_BY_RANK.length) out.push(LAYERS_BY_RANK[idx + 1]!);
  return out;
}

type FilterOpts = {
  layers: readonly LocalityLayer[];
  category?: ProblemCategory | '';
  locale: string;
};

// Returns merged + locale-resolved list items. English title is the source
// of truth; missing locales fall back to English.
export function getCatalogueEntries(opts: FilterOpts): CatalogueListItem[] {
  const layerSet = new Set(opts.layers);
  const matches = catalogue.entries.filter((e) => {
    if (!layerSet.has(e.layer)) return false;
    if (opts.category && e.category !== opts.category) return false;
    return true;
  });
  const localeKey = (opts.locale.split('-')[0] ?? 'en') as CatalogueLocale;
  return matches.map((e) => toListItem(e, localeKey));
}

function toListItem(e: CatalogueEntry, locale: CatalogueLocale): CatalogueListItem {
  const title = e.title_i18n[locale] ?? e.title_i18n.en;
  const summary = e.summary_i18n?.[locale] ?? e.summary_i18n?.en ?? '';
  return {
    source: 'catalogue',
    id: e.id,
    layer: e.layer,
    category: e.category,
    title,
    summary,
    default_tags: e.default_tags ?? [],
    severity_hint: e.severity_hint ?? 3,
  };
}

// Deterministic shuffle keyed on string seed. mulberry32 PRNG — small,
// fast, and stable across Node + browser. Returns a new array.
export function seededShuffle<T>(input: readonly T[], seed: string): T[] {
  const arr = [...input];
  const rng = mulberry32(hashSeed(seed));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number): () => number {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getEntryById(id: string): CatalogueEntry | undefined {
  return catalogue.entries.find((e) => e.id === id);
}

export function dayOfYear(d: Date = new Date()): number {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const ms = d.getTime() - start;
  return Math.floor(ms / 86_400_000);
}
