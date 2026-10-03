import type { PurposeSectionKey } from '@sevapremi/validators';

// Field + coach-copy config for the Purpose & Contribution Profile sections
// (P4 Slice D ships Part 1: identity long-tail, learning journey, values).
// Plain data — imported by both the server page and the client editor card.

export type PurposeFieldKind = 'text' | 'textarea' | 'list';

export type PurposeField = {
  key: string;
  label: string;
  kind: PurposeFieldKind;
  placeholder?: string;
  /** Scalar fields only — lists are bounded per-item by the Zod schema. */
  maxLength?: number;
};

export type PurposeSectionConfig = {
  key: Extract<
    PurposeSectionKey,
    | 'identity_extras'
    | 'learning'
    | 'values'
    | 'nature'
    | 'lifestyle'
    | 'wishlist'
    | 'communities_extras'
  >;
  title: string;
  headingId: string;
  coachMessage: string;
  coachCta: string;
  fields: PurposeField[];
};

// 'inspirations' stores a repeatable list of {name, category, note} objects, not
// flat scalar/list fields — it gets its own config shape + editor/body pair
// (PurposeInspirationsCard / PurposeInspirationsBody) rather than reusing the
// field-driven PurposeSectionConfig above.
export type PurposeInspirationsConfig = {
  key: Extract<PurposeSectionKey, 'inspirations'>;
  title: string;
  headingId: string;
  coachMessage: string;
  coachCta: string;
};

export const PURPOSE_SECTION_IDENTITY: PurposeSectionConfig = {
  key: 'identity_extras',
  title: 'Life purpose',
  headingId: 'purpose-identity-heading',
  coachMessage:
    'Share what drives you — your life purpose, your work, and the languages you speak.',
  coachCta: 'Add your life purpose',
  fields: [
    {
      key: 'life_purpose',
      label: 'Life purpose',
      kind: 'textarea',
      placeholder: 'What are you here to do? A few honest sentences.',
      maxLength: 500,
    },
    {
      key: 'occupation',
      label: 'Occupation',
      kind: 'text',
      placeholder: 'What you do for a living',
      maxLength: 200,
    },
    {
      key: 'languages',
      label: 'Languages',
      kind: 'list',
      placeholder: 'Hindi, English, Kannada…',
    },
  ],
};

export const PURPOSE_SECTION_LEARNING: PurposeSectionConfig = {
  key: 'learning',
  title: 'Learning journey',
  headingId: 'purpose-learning-heading',
  coachMessage: "Show fellow members what you're learning and the skills you bring.",
  coachCta: 'Add your learning journey',
  fields: [
    {
      key: 'topics_learning',
      label: 'Learning now',
      kind: 'list',
      placeholder: 'Topics you are studying today',
    },
    {
      key: 'topics_wanted',
      label: 'Want to learn',
      kind: 'list',
      placeholder: 'Topics on your list',
    },
    {
      key: 'skills_have',
      label: 'Skills I have',
      kind: 'list',
      placeholder: 'Skills you can offer',
    },
    {
      key: 'skills_wanted',
      label: 'Skills I want',
      kind: 'list',
      placeholder: 'Skills you are building',
    },
    {
      key: 'books',
      label: 'Books that shaped me',
      kind: 'list',
      placeholder: 'Titles, comma-separated',
    },
    {
      key: 'mentors_freeform',
      label: 'Mentors & guides',
      kind: 'list',
      placeholder: 'People you learn from',
    },
  ],
};

export const PURPOSE_SECTION_VALUES: PurposeSectionConfig = {
  key: 'values',
  title: 'Personal values',
  headingId: 'purpose-values-heading',
  coachMessage: 'Name the values and principles that guide your seva.',
  coachCta: 'Add your values',
  fields: [
    { key: 'core_values', label: 'Core values', kind: 'list', placeholder: 'Seva, truthfulness…' },
    {
      key: 'principles',
      label: 'Principles I live by',
      kind: 'list',
      placeholder: 'Comma-separated',
    },
    { key: 'habits', label: 'Daily habits', kind: 'list', placeholder: 'Comma-separated' },
  ],
};

// P4 Slice E — People Who Inspire Me ships as PURPOSE_SECTION_INSPIRATIONS
// below (PurposeInspirationsConfig); Nature & Environment is the second Slice
// E section and fits the flat-field shape, so it lives here.
export const PURPOSE_SECTION_INSPIRATIONS: PurposeInspirationsConfig = {
  key: 'inspirations',
  title: 'People who inspire me',
  headingId: 'purpose-inspirations-heading',
  coachMessage: 'Name the people whose example moves you — near or far, living or gone.',
  coachCta: 'Add someone who inspires you',
};

export const PURPOSE_SECTION_NATURE: PurposeSectionConfig = {
  key: 'nature',
  title: 'Nature & environment',
  headingId: 'purpose-nature-heading',
  coachMessage: 'Share the causes you care about and the practices you keep for the planet.',
  coachCta: 'Add your nature & environment causes',
  fields: [
    {
      key: 'causes',
      label: 'Causes I care about',
      kind: 'list',
      placeholder: 'River cleanup, tree planting…',
    },
    {
      key: 'practices',
      label: 'Practices I keep',
      kind: 'list',
      placeholder: 'Composting, no single-use plastic…',
    },
  ],
};

// P4 Slice F — Happiness & Lifestyle, Wishlist & Legacy, and the Communities
// long-tail (loved living in / aspire to live in / online communities).
export const PURPOSE_SECTION_LIFESTYLE: PurposeSectionConfig = {
  key: 'lifestyle',
  title: 'Happiness & lifestyle',
  headingId: 'purpose-lifestyle-heading',
  coachMessage: 'What makes you happy outside of work — hobbies, sport, music, food, travel?',
  coachCta: 'Add your happiness & lifestyle',
  fields: [
    { key: 'hobbies', label: 'Hobbies', kind: 'list', placeholder: 'Gardening, painting…' },
    { key: 'sports', label: 'Sports', kind: 'list', placeholder: 'Badminton, trekking…' },
    { key: 'practices', label: 'Practices', kind: 'list', placeholder: 'Yoga, meditation…' },
    { key: 'music', label: 'Music', kind: 'list', placeholder: 'Carnatic, indie, folk…' },
    {
      key: 'travel_style',
      label: 'Travel style',
      kind: 'list',
      placeholder: 'Backpacking, pilgrimage…',
    },
    { key: 'food', label: 'Food', kind: 'list', placeholder: 'South Indian, home-cooked…' },
  ],
};

export const PURPOSE_SECTION_WISHLIST: PurposeSectionConfig = {
  key: 'wishlist',
  title: 'Wishlist & legacy',
  headingId: 'purpose-wishlist-heading',
  coachMessage: 'What are your dreams, your bucket list, and the legacy you want to leave?',
  coachCta: 'Add your wishlist',
  fields: [
    { key: 'dreams', label: 'Dreams', kind: 'list', placeholder: 'What you dream of doing' },
    {
      key: 'bucket_list',
      label: 'Bucket list',
      kind: 'list',
      placeholder: 'Places, experiences…',
    },
    { key: 'life_goals', label: 'Life goals', kind: 'list', placeholder: 'Comma-separated' },
    {
      key: 'legacy',
      label: 'The legacy I want to leave',
      kind: 'textarea',
      placeholder: 'What you hope people remember, or what changes because you were here.',
      maxLength: 500,
    },
  ],
};

export const PURPOSE_SECTION_COMMUNITIES_EXTRAS: PurposeSectionConfig = {
  key: 'communities_extras',
  title: 'More communities',
  headingId: 'purpose-communities-extras-heading',
  coachMessage: 'Places you loved living in, places you hope to live in, and communities online.',
  coachCta: 'Add more communities',
  fields: [
    {
      key: 'loved_living_in',
      label: 'Loved living in',
      kind: 'list',
      placeholder: 'Cities, towns, neighbourhoods…',
    },
    {
      key: 'aspire_to_live_in',
      label: 'Aspire to live in',
      kind: 'list',
      placeholder: 'Where you hope to live one day',
    },
    {
      key: 'online',
      label: 'Online communities',
      kind: 'list',
      placeholder: 'Forums, groups, Discords…',
    },
  ],
};
