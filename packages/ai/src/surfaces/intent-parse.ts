// Stage A homepage "Quick search" intent classifier.
//
// Pure pattern matching — NO LLM call, NO Anthropic cost, runs in < 1ms.
// Stage B (next PR) swaps this file for a real Claude Haiku 4.5 call and
// keeps the same input/output shape so the call-sites do not change.
//
// Why this file lives in packages/ai: AGENTS.md "Architecture boundaries"
// keeps every LLM / inference surface behind a single package boundary so
// (a) Stage A → Stage B is a one-file swap, (b) ai_interactions logging
// can be added in one place when Stage B ships, and (c) apps/web stays
// free of any "this is what the AI does" knowledge.

import { PROBLEM_CATEGORIES, type ProblemCategory } from '@sevapremi/validators';

export type IntentParseInput = {
  query: string;
};

export type IntentParseOutput = {
  category: ProblemCategory | null;
  locality: string | null;
  query: string;
  matched: boolean;
};

// Per-category keyword vocabulary. English first, common Hindi
// transliterations second. Kept deliberately small — high precision
// over high recall, so we never miscategorise. Misses fall through to
// `category: null` and the user lands on `/problems?q=<raw>`.
const CATEGORY_KEYWORDS: Record<ProblemCategory, string[]> = {
  waste: ['garbage', 'trash', 'dump', 'plastic', 'litter', 'kachra', 'kuda', 'waste'],
  water: ['water', 'tap', 'pipe', 'borewell', 'paani', 'pani', 'leak', 'supply'],
  sanitation: ['toilet', 'sewage', 'drain', 'shauchalaya', 'open defecation', 'sanitation'],
  health: ['hospital', 'clinic', 'doctor', 'dengue', 'malaria', 'aspataal', 'fever', 'health'],
  education: ['school', 'college', 'teacher', 'classroom', 'paathshaala', 'education'],
  public_safety: ['safety', 'crime', 'streetlight', 'street light', 'accident', 'police'],
  transport: ['road', 'bus', 'auto', 'pothole', 'traffic', 'rasta', 'sadak', 'transport'],
  energy: ['power', 'electricity', 'bijli', 'load shedding', 'solar', 'grid'],
  housing: ['housing', 'rent', 'slum', 'eviction', 'makaan', 'home'],
  livelihood: ['job', 'livelihood', 'income', 'rozgar', 'wage', 'mgnrega', 'employment'],
  environment: ['tree', 'forest', 'air', 'pollution', 'lake', 'river', 'environment'],
  women_safety: ['women', 'harassment', 'mahila', 'eve teasing', 'molestation', 'safety'],
  child_welfare: ['child', 'children', 'anganwadi', 'bachcha', 'bachche', 'creche'],
  governance: ['corruption', 'rti', 'governance', 'ward officer', 'panchayat', 'sarpanch'],
  other: [],
};

// Curated locality list. Same shape as PRESETS in
// apps/web/components/location-picker.tsx, plus a few common
// Bangalore / Pune / Mumbai ward names that users actually type.
//
// Match: case-insensitive substring, longest match wins so
// "bommanahalli" beats "ward" if both appear.
const LOCALITY_HINTS: string[] = [
  'All India',
  'Auroville',
  'Tiruvannamalai',
  'Tiru',
  'Dharamshala',
  'McLeod Ganj',
  'Bir',
  'Guwahati',
  'Patdi',
  'Patdi Block',
  'Bangalore',
  'Bengaluru',
  'Koramangala',
  'Bommanahalli',
  'Indiranagar',
  'Bellandur',
  'Whitefield',
  'Pune',
  'Hadapsar',
  'Warje',
  'Mumbai',
  'Dharavi',
  'Mankhurd',
  'Bandra',
  'Jaipur',
  'Indore',
  'Coimbatore',
];

function findCategory(lower: string): ProblemCategory | null {
  for (const cat of PROBLEM_CATEGORIES) {
    const kws = CATEGORY_KEYWORDS[cat];
    for (const kw of kws) {
      if (lower.includes(kw)) return cat;
    }
  }
  return null;
}

function findLocality(lower: string): string | null {
  let best: string | null = null;
  for (const hint of LOCALITY_HINTS) {
    const h = hint.toLowerCase();
    if (lower.includes(h)) {
      if (!best || h.length > best.length) best = hint;
    }
  }
  return best;
}

export function parseIntent(input: IntentParseInput): IntentParseOutput {
  const raw = input.query.trim();
  if (!raw) return { category: null, locality: null, query: '', matched: false };
  const lower = raw.toLowerCase();
  const category = findCategory(lower);
  const locality = findLocality(lower);
  return {
    category,
    locality,
    query: raw,
    matched: Boolean(category || locality),
  };
}

// Build the destination URL the homepage quick-search redirects to.
// Locale-prefixed; client-side navigation uses next-intl's <Link>, but
// the server action returns a plain string and uses next/navigation's
// redirect() which respects the locale prefix.
export function intentToProblemsHref(parsed: IntentParseOutput, locale: string): string {
  const params = new URLSearchParams();
  if (parsed.category) params.set('category', parsed.category);
  if (parsed.locality && parsed.locality !== 'All India') {
    params.set('locality', parsed.locality);
  }
  if (parsed.query && !parsed.matched) {
    params.set('q', parsed.query);
  }
  const qs = params.toString();
  const base = `/${locale}/problems`;
  return qs ? `${base}?${qs}` : base;
}
