// Display helpers for the Solution Marketplace expert/innovator directories
// (P3.13 Slices 7–8). Pure functions — unit-tested in facet-display.test.ts.

// authority_credentials.kind → human label (the 16 verified-credential kinds from
// 20260523000003_v2_c2_authority.sql). Unknown kinds humanise gracefully.
export const CREDENTIAL_LABELS: Record<string, string> = {
  verified_doctor: 'Verified Doctor',
  verified_lawyer: 'Verified Lawyer',
  verified_engineer: 'Verified Engineer',
  verified_teacher: 'Verified Teacher',
  verified_journalist: 'Verified Journalist',
  verified_accountant: 'Verified Accountant',
  verified_researcher: 'Verified Researcher',
  verified_social_worker: 'Verified Social Worker',
  verified_nurse: 'Verified Nurse',
  verified_architect: 'Verified Architect',
  verified_farmer: 'Verified Farmer',
  public_figure: 'Public Figure',
  media_outlet: 'Media Outlet',
  local_authority: 'Local Authority',
  ngo_official: 'NGO Official',
  gov_official: 'Government Official',
};

export function humanise(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function credentialLabel(kind: string): string {
  return CREDENTIAL_LABELS[kind] ?? humanise(kind);
}

// Expert engagement model (validators EXPERT_ENGAGEMENTS).
export const ENGAGEMENT_LABELS: Record<string, string> = {
  pro_bono: 'Pro bono',
  advisory: 'Advisory',
  paid: 'Paid engagements',
};

export function engagementLabel(kind: string | null | undefined): string | null {
  if (!kind) return null;
  return ENGAGEMENT_LABELS[kind] ?? humanise(kind);
}

// Innovator stage model (validators INNOVATOR_STAGES).
export const STAGE_LABELS: Record<string, string> = {
  idea: 'Idea',
  pilot: 'Pilot',
  scaling: 'Scaling',
  established: 'Established',
};

export function stageLabel(stage: string | null | undefined): string | null {
  if (!stage) return null;
  return STAGE_LABELS[stage] ?? humanise(stage);
}

// Escape SQL LIKE/ILIKE metacharacters so a literal % / _ / \ in a user query
// isn't treated as a wildcard. Used before building `%${q}%` ilike patterns.
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

// Guard a user-provided URL: return it only when http(s), else null. Blocks
// javascript:/data: hrefs from stored facet links — rendering must never trust
// them, even though the validator also restricts the shape.
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

export function nameInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0]?.[0] ?? '?').toUpperCase();
  return ((parts[0]?.[0] ?? '') + (parts[parts.length - 1]?.[0] ?? '')).toUpperCase();
}

// A `profile_facets`-joined-`profiles` row as PostgREST returns it. The embedded
// to-one relationship comes back as an object, but typegen sometimes widens it to
// an array — `firstProfile` normalises either shape.
type EmbeddedProfile = {
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
};

export type FacetProfileRow = {
  profile_id: string;
  headline: string | null;
  summary_md: string | null;
  tags: string[] | null;
  data: Record<string, unknown> | null;
  featured?: boolean | null;
  profiles: EmbeddedProfile | EmbeddedProfile[] | null;
};

export function firstProfile(p: FacetProfileRow['profiles']): EmbeddedProfile | null {
  if (!p) return null;
  return Array.isArray(p) ? (p[0] ?? null) : p;
}

export type FacetCardData = {
  username: string;
  displayName: string;
  initials: string;
  headline: string | null;
  tags: string[];
  featured: boolean;
};

// Map a listed facet row to card data; returns null when the embedded profile is
// missing or has no username (defensive — RLS should already exclude these).
export function facetCardFromRow(row: FacetProfileRow): FacetCardData | null {
  const prof = firstProfile(row.profiles);
  if (!prof?.username) return null;
  const displayName = prof.display_name?.trim() || prof.username;
  return {
    username: prof.username,
    displayName,
    initials: nameInitials(displayName),
    headline: row.headline?.trim() || null,
    tags: (row.tags ?? []).filter(Boolean).slice(0, 6),
    featured: Boolean(row.featured),
  };
}
