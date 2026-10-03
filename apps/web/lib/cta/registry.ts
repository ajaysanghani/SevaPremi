import type { PersonaKey } from '@sevapremi/validators';

export type CtaAction = {
  label: string;
  action: string;
  primary: boolean;
};

export type EntityType =
  | 'problem'
  | 'idea'
  | 'inspiration'
  | 'tag'
  | 'solution_blueprint'
  | 'event'
  | 'person'
  | 'organization'
  | 'mission';

type EligibilityCheck = (personas: PersonaKey[]) => boolean;

type CtaEntry = {
  entityType: EntityType;
  persona: PersonaKey | 'anyone';
  ctas: CtaAction[];
  eligibility: EligibilityCheck;
};

// Keyed by the SevaSaathi persona vocabulary (PERSONA_KEYS). `sevapremi`
// is the default every member holds, so its CTAs are the universal baseline.
// Expert / Donor badge-gated CTAs deepen once Authority Badges ship.
const REGISTRY: CtaEntry[] = [
  // ── Problem × SevaPremi (default member)
  {
    entityType: 'problem',
    persona: 'sevapremi',
    eligibility: (p) => p.includes('sevapremi'),
    ctas: [
      { label: 'Verify', action: 'reaction:verify', primary: true },
      { label: 'Like', action: 'reaction:like', primary: false },
      { label: 'Share', action: 'reaction:share', primary: false },
      { label: 'Add detail', action: 'add_detail', primary: false },
    ],
  },
  // ── Problem × Leader
  {
    entityType: 'problem',
    persona: 'leader',
    eligibility: (p) => p.includes('leader'),
    ctas: [{ label: 'Join existing mission', action: 'mission:join', primary: true }],
  },
  // ── Problem × Connector
  {
    entityType: 'problem',
    persona: 'connector',
    eligibility: (p) => p.includes('connector'),
    ctas: [{ label: 'Mobilise residents', action: 'mobilise', primary: true }],
  },
  // ── Problem × Influencer
  {
    entityType: 'problem',
    persona: 'influencer',
    eligibility: (p) => p.includes('influencer'),
    ctas: [{ label: 'Amplify', action: 'amplify', primary: true }],
  },
  // ── Idea × SevaPremi
  {
    entityType: 'idea',
    persona: 'sevapremi',
    eligibility: (p) => p.includes('sevapremi'),
    ctas: [
      { label: 'Like', action: 'reaction:like', primary: true },
      { label: 'Add your idea', action: 'idea:new', primary: false },
    ],
  },
  // ── Idea × Innovator
  {
    entityType: 'idea',
    persona: 'innovator',
    eligibility: (p) => p.includes('innovator'),
    ctas: [{ label: 'Develop into template', action: 'template:draft', primary: true }],
  },
  // ── Inspiration × Anyone — universal CTAs.
  //    template:draft fires the Inspiration → Template prefill flow.
  {
    entityType: 'inspiration',
    persona: 'anyone',
    eligibility: () => true,
    ctas: [
      { label: 'Build Solution Blueprint from this', action: 'template:draft', primary: true },
      { label: 'Like', action: 'reaction:like', primary: false },
      { label: 'Save', action: 'reaction:save', primary: false },
    ],
  },
  // ── Inspiration × Influencer
  {
    entityType: 'inspiration',
    persona: 'influencer',
    eligibility: (p) => p.includes('influencer'),
    ctas: [{ label: 'Share another', action: 'inspiration:new', primary: true }],
  },
  // ── Tag × Anyone — default CTA on a tag hub page
  {
    entityType: 'tag',
    persona: 'anyone',
    eligibility: () => true,
    ctas: [{ label: 'Report a problem with this tag', action: 'problem:new', primary: true }],
  },
  // ── Tag × Influencer
  {
    entityType: 'tag',
    persona: 'influencer',
    eligibility: (p) => p.includes('influencer'),
    ctas: [
      { label: 'Share an Inspiration with this tag', action: 'inspiration:new', primary: true },
    ],
  },
  // ── Tag × Innovator
  {
    entityType: 'tag',
    persona: 'innovator',
    eligibility: (p) => p.includes('innovator'),
    ctas: [{ label: 'Author a Solution Blueprint', action: 'template:draft', primary: true }],
  },

  // ── Solution Blueprint × Anyone — universal CTAs. Authoring is open to every
  //    signed-in member (drafts go through verification before publishing), so
  //    template:draft is a universal secondary CTA, not persona-gated.
  {
    entityType: 'solution_blueprint',
    persona: 'anyone',
    eligibility: () => true,
    ctas: [
      { label: 'Adopt — form a Mission Circle', action: 'mission:from-template', primary: true },
      { label: 'Author a Solution Blueprint', action: 'template:draft', primary: false },
    ],
  },
  // ── Solution Blueprint × Leader
  {
    entityType: 'solution_blueprint',
    persona: 'leader',
    eligibility: (p) => p.includes('leader'),
    ctas: [
      { label: 'Adopt — form a Mission Circle', action: 'mission:from-template', primary: true },
      { label: 'Author another template', action: 'template:draft', primary: false },
    ],
  },
  // ── Solution Blueprint × Expert
  {
    entityType: 'solution_blueprint',
    persona: 'expert',
    eligibility: (p) => p.includes('expert'),
    ctas: [{ label: 'Verify', action: 'template:verify', primary: true }],
  },
  // ── Solution Blueprint × Innovator
  {
    entityType: 'solution_blueprint',
    persona: 'innovator',
    eligibility: (p) => p.includes('innovator'),
    ctas: [{ label: 'View adoption history', action: 'template:adoption-history', primary: true }],
  },

  // ── Event × Anyone — universal CTA on a meetup detail page.
  //    Host-specific CTAs (Manage / Cancel) live in the page itself, gated
  //    by `host_id === auth.uid()`, not in this registry.
  {
    entityType: 'event',
    persona: 'anyone',
    eligibility: () => true,
    ctas: [
      { label: 'RSVP', action: 'event:rsvp', primary: true },
      { label: 'Share', action: 'reaction:share', primary: false },
    ],
  },
  // ── Event × SevaPremi
  {
    entityType: 'event',
    persona: 'sevapremi',
    eligibility: (p) => p.includes('sevapremi'),
    ctas: [
      { label: 'RSVP', action: 'event:rsvp', primary: true },
      { label: 'Save', action: 'reaction:save', primary: false },
      { label: 'Share', action: 'reaction:share', primary: false },
    ],
  },
  // ── Event × Connector
  {
    entityType: 'event',
    persona: 'connector',
    eligibility: (p) => p.includes('connector'),
    ctas: [
      { label: 'RSVP', action: 'event:rsvp', primary: true },
      { label: 'Invite neighbours', action: 'mobilise', primary: false },
    ],
  },
  // ── Event × Leader
  {
    entityType: 'event',
    persona: 'leader',
    eligibility: (p) => p.includes('leader'),
    ctas: [
      { label: 'RSVP', action: 'event:rsvp', primary: true },
      { label: 'Share', action: 'reaction:share', primary: false },
    ],
  },

  // ── Person (SevaSaathi profile) × Anyone — universal CTAs.
  //    Persona-specific people CTAs (e.g. "Endorse" for experts) land with
  //    Authority Badges in a later phase. "invite" opens the affiliate-link
  //    share sheet (Phase 4).
  {
    entityType: 'person',
    persona: 'anyone',
    eligibility: () => true,
    ctas: [
      { label: 'Follow', action: 'follow', primary: true },
      { label: 'Invite to SevaPremi', action: 'affiliate:invite', primary: false },
      { label: 'Share', action: 'reaction:share', primary: false },
    ],
  },

  // ── Organization (SevaOrganization) × Anyone — universal CTAs.
  //    Owner/admin management CTAs are gated inside the page by membership,
  //    not in this registry.
  {
    entityType: 'organization',
    persona: 'anyone',
    eligibility: () => true,
    ctas: [
      { label: 'Follow', action: 'follow', primary: true },
      { label: 'Share', action: 'reaction:share', primary: false },
    ],
  },

  // ── Mission × Anyone — universal CTAs.
  //    Create/manage CTAs are gated by the `leader` persona below.
  {
    entityType: 'mission',
    persona: 'anyone',
    eligibility: () => true,
    ctas: [
      { label: 'Follow', action: 'mission:follow', primary: true },
      { label: 'Share', action: 'reaction:share', primary: false },
    ],
  },
  // ── Mission × SevaPremi (authenticated member) — fund referral (rule 6 non-custody).
  //    Owner/manager exclusion is enforced at the server action level.
  {
    entityType: 'mission',
    persona: 'sevapremi',
    eligibility: (p) => p.includes('sevapremi'),
    ctas: [{ label: 'Fund this Mission', action: 'mission:fund', primary: false }],
  },
  // ── Mission × Leader — SevaLeader/steward can propose a new Mission.
  //    This CTA gates the /missions/create form; the page also does a
  //    server-side persona check so non-leaders can't reach it directly.
  {
    entityType: 'mission',
    persona: 'leader',
    eligibility: (p) => p.includes('leader'),
    ctas: [{ label: 'Propose a Mission', action: 'mission:create', primary: true }],
  },
  // ── Mission × Expert
  {
    entityType: 'mission',
    persona: 'expert',
    eligibility: (p) => p.includes('expert'),
    ctas: [{ label: 'Volunteer expertise', action: 'mission:volunteer-expertise', primary: false }],
  },
  // ── Mission × Connector
  {
    entityType: 'mission',
    persona: 'connector',
    eligibility: (p) => p.includes('connector'),
    ctas: [{ label: 'Mobilise for this Mission', action: 'mission:mobilise', primary: false }],
  },
];

export function getCtas(entityType: EntityType, personas: PersonaKey[]): CtaAction[] {
  const seen = new Set<string>();
  const result: CtaAction[] = [];

  for (const entry of REGISTRY) {
    if (entry.entityType !== entityType) continue;
    if (entry.persona !== 'anyone' && !entry.eligibility(personas)) continue;
    for (const cta of entry.ctas) {
      if (!seen.has(cta.action)) {
        seen.add(cta.action);
        result.push(cta);
      }
    }
  }

  return result.sort((a, b) => (b.primary ? 1 : 0) - (a.primary ? 1 : 0));
}
