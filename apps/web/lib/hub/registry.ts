// Config-driven hub definitions — the single place future section changes happen.
// Mirrors the CTA registry pattern: flip enabled:false to true + add a fetcher
// to light up swavikas/sahayog-bazaar on every hub with zero page rework.

export type HubKind = 'locality' | 'category' | 'tag';

export type HubSectionKey =
  | 'members'
  | 'problems'
  | 'blueprints'
  | 'circles'
  | 'missions'
  | 'events'
  | 'local_circles'
  | 'orgs'
  | 'tags'
  | 'swavikas'
  | 'sevashop';

export type HubSectionDef = {
  key: HubSectionKey;
  label: string;
  enabled: boolean;
  viewAllHref: (slug: string) => string;
  emptyCoaching: string;
};

export type HubAddCta = {
  label: string;
  href: (slug: string) => string;
  primary: boolean;
};

export type HubConfig = {
  kind: HubKind;
  basePath: string;
  entityType: 'locality' | 'category' | 'tag';
  sections: HubSectionDef[];
  addCtas: HubAddCta[];
  jsonLdType: 'Place' | 'DefinedTerm' | 'CategoryCode';
};

export const HUBS: Record<HubKind, HubConfig> = {
  tag: {
    kind: 'tag',
    basePath: '/tags',
    entityType: 'tag',
    sections: [
      {
        key: 'problems',
        label: 'Problems',
        enabled: true,
        viewAllHref: (slug) => `/problems?tag=${slug}`,
        emptyCoaching: 'No problems tagged yet. Be the first to report one.',
      },
      {
        key: 'circles',
        label: 'Action Circles',
        enabled: true,
        viewAllHref: (slug) => `/action-circles?tag=${slug}`,
        emptyCoaching: 'No action circles on this topic yet. Start one.',
      },
      {
        key: 'missions',
        label: 'Missions',
        enabled: true,
        viewAllHref: (slug) => `/missions?tag=${slug}`,
        emptyCoaching: 'No missions on this topic yet. Propose one.',
      },
      {
        key: 'events',
        label: 'Events',
        enabled: true,
        viewAllHref: (slug) => `/sneh-milan?tag=${slug}`,
        emptyCoaching: 'No events tagged yet. Host a Sneh Milan.',
      },
      {
        key: 'orgs',
        label: 'Organizations',
        enabled: true,
        viewAllHref: (slug) => `/stakeholders?tag=${slug}`,
        emptyCoaching: 'No organizations tagged yet.',
      },
      {
        key: 'swavikas',
        label: 'Samaj Vikas',
        enabled: false,
        viewAllHref: (slug) => `/samaj-vikas?tag=${slug}`,
        emptyCoaching: 'Samaj Vikas programs coming soon.',
      },
      {
        key: 'sevashop',
        label: 'Sahayog Bazaar',
        enabled: false,
        viewAllHref: (slug) => `/sahayog-bazaar?tag=${slug}`,
        emptyCoaching: 'Sahayog Bazaar coming soon.',
      },
    ],
    addCtas: [
      { label: 'Report a problem', href: (slug) => `/problems/new?tag=${slug}`, primary: true },
    ],
    jsonLdType: 'DefinedTerm',
  },

  locality: {
    kind: 'locality',
    basePath: '/localities',
    entityType: 'locality',
    sections: [
      {
        key: 'members',
        label: 'Members',
        enabled: true,
        viewAllHref: (slug) => `/members?locality=${slug}`,
        emptyCoaching: 'No members in this locality yet. Invite your neighbours.',
      },
      {
        key: 'problems',
        label: 'Problems',
        enabled: true,
        viewAllHref: (slug) => `/problems?locality=${slug}`,
        emptyCoaching: 'No problems reported here yet. Be the first.',
      },
      {
        key: 'blueprints',
        label: 'Solution Blueprints',
        enabled: true,
        viewAllHref: (slug) => `/solution-blueprints?locality=${slug}`,
        emptyCoaching: 'No solution blueprints here yet.',
      },
      {
        key: 'circles',
        label: 'Action Circles',
        enabled: true,
        viewAllHref: (slug) => `/action-circles?locality=${slug}`,
        emptyCoaching: 'No action circles in this area yet. Start one.',
      },
      {
        key: 'missions',
        label: 'Missions',
        enabled: true,
        viewAllHref: (slug) => `/missions?locality=${slug}`,
        emptyCoaching: 'No missions in this area yet.',
      },
      {
        key: 'events',
        label: 'Events',
        enabled: true,
        viewAllHref: (slug) => `/sneh-milan?locality=${slug}`,
        emptyCoaching: 'No events in this area yet. Host a Sneh Milan.',
      },
      {
        key: 'local_circles',
        label: 'Local Circles',
        enabled: true,
        viewAllHref: (slug) => `/local-circles?locality=${slug}`,
        emptyCoaching: 'No local circles here yet.',
      },
      {
        key: 'orgs',
        label: 'Organizations',
        enabled: true,
        viewAllHref: (slug) => `/stakeholders?locality=${slug}`,
        emptyCoaching: 'No organizations registered here yet.',
      },
      {
        key: 'swavikas',
        label: 'Samaj Vikas',
        enabled: false,
        viewAllHref: (slug) => `/samaj-vikas?locality=${slug}`,
        emptyCoaching: 'Samaj Vikas programs coming soon.',
      },
      {
        key: 'sevashop',
        label: 'Sahayog Bazaar',
        enabled: false,
        viewAllHref: (slug) => `/sahayog-bazaar?locality=${slug}`,
        emptyCoaching: 'Sahayog Bazaar coming soon.',
      },
    ],
    addCtas: [
      {
        label: 'Report a problem',
        href: (slug) => `/problems/new?locality=${slug}`,
        primary: true,
      },
    ],
    jsonLdType: 'Place',
  },

  category: {
    kind: 'category',
    basePath: '/categories',
    entityType: 'category',
    sections: [
      {
        key: 'problems',
        label: 'Problems',
        enabled: true,
        viewAllHref: (slug) => `/problems?category=${slug}`,
        emptyCoaching: 'No problems in this category yet.',
      },
      {
        key: 'circles',
        label: 'Action Circles',
        enabled: true,
        viewAllHref: (slug) => `/action-circles?category=${slug}`,
        emptyCoaching: 'No action circles in this category yet.',
      },
      {
        key: 'missions',
        label: 'Missions',
        enabled: true,
        viewAllHref: (slug) => `/missions?category=${slug}`,
        emptyCoaching: 'No missions in this category yet.',
      },
      {
        key: 'events',
        label: 'Events',
        enabled: true,
        viewAllHref: (slug) => `/sneh-milan?category=${slug}`,
        emptyCoaching: 'No events in this category yet.',
      },
      {
        key: 'orgs',
        label: 'Organizations',
        enabled: true,
        viewAllHref: (slug) => `/stakeholders?category=${slug}`,
        emptyCoaching: 'No organizations in this category yet.',
      },
      {
        key: 'swavikas',
        label: 'Samaj Vikas',
        enabled: false,
        viewAllHref: (slug) => `/samaj-vikas?category=${slug}`,
        emptyCoaching: 'Samaj Vikas programs coming soon.',
      },
      {
        key: 'sevashop',
        label: 'Sahayog Bazaar',
        enabled: false,
        viewAllHref: (slug) => `/sahayog-bazaar?category=${slug}`,
        emptyCoaching: 'Sahayog Bazaar coming soon.',
      },
    ],
    addCtas: [
      {
        label: 'Report a problem',
        href: (slug) => `/problems/new?category=${slug}`,
        primary: true,
      },
    ],
    jsonLdType: 'CategoryCode',
  },
};
