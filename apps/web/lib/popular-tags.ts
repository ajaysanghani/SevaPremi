// Curated catalog of popular civic tags. Used by /[locale]/tags as a
// fallback when the live tag_registry table is empty or unreachable
// (e.g. local preview without a real DB). Each tag links to
// /problems?tag=<slug>.
//
// Order is loosely thematic (environment → food → health → education →
// safety → infra → governance → demographics → areas → other) so a
// single grid scan reads naturally.

export type PopularTag = {
  slug: string;
  category:
    | 'environment'
    | 'food'
    | 'health'
    | 'education'
    | 'safety'
    | 'infra'
    | 'governance'
    | 'people'
    | 'area'
    | 'other';
};

export const POPULAR_TAGS: PopularTag[] = [
  // Environment
  { slug: 'water', category: 'environment' },
  { slug: 'air', category: 'environment' },
  { slug: 'noise', category: 'environment' },
  { slug: 'waste', category: 'environment' },
  { slug: 'plastic', category: 'environment' },
  { slug: 'climate', category: 'environment' },
  { slug: 'trees', category: 'environment' },
  { slug: 'biodiversity', category: 'environment' },
  { slug: 'parks', category: 'environment' },
  { slug: 'pollution', category: 'environment' },

  // Food & livelihood
  { slug: 'food', category: 'food' },
  { slug: 'farming', category: 'food' },
  { slug: 'hunger', category: 'food' },
  { slug: 'nutrition', category: 'food' },
  { slug: 'agri', category: 'food' },
  { slug: 'mandi', category: 'food' },

  // Health
  { slug: 'health', category: 'health' },
  { slug: 'mental-health', category: 'health' },
  { slug: 'addiction', category: 'health' },
  { slug: 'sanitation', category: 'health' },
  { slug: 'hygiene', category: 'health' },
  { slug: 'vaccination', category: 'health' },
  { slug: 'ambulance', category: 'health' },

  // Education
  { slug: 'education', category: 'education' },
  { slug: 'schools', category: 'education' },
  { slug: 'teachers', category: 'education' },
  { slug: 'scholarships', category: 'education' },
  { slug: 'skills', category: 'education' },

  // Safety
  { slug: 'safety', category: 'safety' },
  { slug: 'women-safety', category: 'safety' },
  { slug: 'child-safety', category: 'safety' },
  { slug: 'police', category: 'safety' },
  { slug: 'lighting', category: 'safety' },
  { slug: 'harassment', category: 'safety' },

  // Infrastructure
  { slug: 'roads', category: 'infra' },
  { slug: 'transport', category: 'infra' },
  { slug: 'electricity', category: 'infra' },
  { slug: 'housing', category: 'infra' },
  { slug: 'drainage', category: 'infra' },
  { slug: 'internet', category: 'infra' },

  // Governance
  { slug: 'governance', category: 'governance' },
  { slug: 'transparency', category: 'governance' },
  { slug: 'rti', category: 'governance' },
  { slug: 'grievances', category: 'governance' },
  { slug: 'schemes', category: 'governance' },

  // People
  { slug: 'women', category: 'people' },
  { slug: 'children', category: 'people' },
  { slug: 'youth', category: 'people' },
  { slug: 'elderly', category: 'people' },
  { slug: 'disability', category: 'people' },

  // Area
  { slug: 'urban', category: 'area' },
  { slug: 'rural', category: 'area' },
  { slug: 'tribal', category: 'area' },

  // Other
  { slug: 'tourism', category: 'other' },
  { slug: 'jobs', category: 'other' },
];

export type TagWithCount = {
  slug: string;
  label: string;
  category: string;
  count: number;
};
