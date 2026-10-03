import {
  purposeFacetData,
  PURPOSE_SECTION_KEYS,
  type PurposeFacetData,
  type PurposeSectionKey,
} from '@sevapremi/validators';

// Purpose facet helpers (ADR 018) shared by the /u/[username] page (visitor
// render filtering) and the purpose server actions (status derivation). Pure —
// unit-tested in purpose.test.ts.

// Tolerant read of a stored `data` jsonb: rows written before a schema change
// (or by editorial tooling) must never crash the profile page — they just
// render as empty until re-saved.
export function parsePurposeData(raw: unknown): PurposeFacetData {
  const parsed = purposeFacetData.safeParse(raw ?? {});
  if (parsed.success) return parsed.data;
  return { visibility: {} };
}

// A section has content when at least one field carries a non-blank string or
// a non-empty array (of strings or of {name,…} objects — inspirations.people).
export function purposeSectionHasContent(
  data: PurposeFacetData,
  section: PurposeSectionKey,
): boolean {
  const sub = data[section];
  if (!sub) return false;
  return Object.values(sub).some((v) => {
    if (typeof v === 'string') return v.trim().length > 0;
    if (Array.isArray(v)) return v.length > 0;
    return false;
  });
}

// True when a visitor may see the section: toggled public AND non-empty. The
// row-level status ('listed') is checked separately — it is the master switch
// and the API-level privacy boundary (ADR 018).
export function purposeSectionVisibleToVisitors(
  data: PurposeFacetData,
  section: PurposeSectionKey,
): boolean {
  return data.visibility[section] === 'public' && purposeSectionHasContent(data, section);
}

// Row status derivation: 'listed' iff at least one content section is both
// non-empty and toggled public — so a member with every toggle off keeps a
// 'draft' row that RLS never exposes publicly (ADR 018).
export function derivePurposeStatus(data: PurposeFacetData): 'draft' | 'listed' {
  return PURPOSE_SECTION_KEYS.some((key) => purposeSectionVisibleToVisitors(data, key))
    ? 'listed'
    : 'draft';
}
