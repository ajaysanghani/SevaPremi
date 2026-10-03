// Editorial sample stories used until the real /stories table ships.
// Shared between the /sneh-milan page's "Sample stories" strip and
// the /stories index. Editorial copy — English only at this stage.
//
// When the real retrospectives table lands the page will swap to a
// server fetch; this fixture stays as the editorial seed.

import type { ProblemCategory } from '@sevapremi/validators';

export type StoryOutcome = 'success' | 'in_progress' | 'abandoned';

export type SampleStory = {
  slug: string;
  /** Headline label (display only). */
  categoryLabel: string;
  /** Tailwind tint pair for the category chip. */
  categoryClass: string;
  /** PROBLEM_CATEGORIES slug — drives the category facet. */
  categorySlug: ProblemCategory;
  /** Outcome facet — success / in-progress / abandoned. */
  outcome: StoryOutcome;
  title: string;
  locality: string;
  excerpt: string;
  /** Approximate ISO date the story closed (or last updated for
   *  in-progress). Drives the "X months ago" caption when rendered. */
  closedAt: string;
};

export const SAMPLE_STORIES: ReadonlyArray<SampleStory> = [
  {
    slug: 'sample-auroville-cleanup',
    categoryLabel: 'Environment',
    categoryClass: 'bg-emerald-100 text-emerald-800',
    categorySlug: 'environment',
    outcome: 'success',
    title: 'A Sunday potluck became a six-month beach-cleanup rota',
    locality: 'Auroville, Tamil Nadu',
    excerpt:
      'Twelve neighbours met for biryani. By the third milan they had a WhatsApp group, a Sunday cleanup rhythm and the panchayat had assigned two waste-bins to the cove.',
    closedAt: '2026-03-08',
  },
  {
    slug: 'sample-bir-kids-library',
    categoryLabel: 'Education',
    categoryClass: 'bg-purple-100 text-purple-800',
    categorySlug: 'education',
    outcome: 'success',
    title: 'An open mic in Bir grew into a free kids’ library',
    locality: 'Bir, Himachal Pradesh',
    excerpt:
      'A storytelling evening pulled in nine families. Over four milans they pooled a 220-book collection in the village reading-room, and a teacher now hosts a Saturday read-aloud.',
    closedAt: '2026-04-22',
  },
  {
    slug: 'sample-dharamshala-elders',
    categoryLabel: 'Community',
    categoryClass: 'bg-amber-100 text-amber-800',
    categorySlug: 'other',
    outcome: 'in_progress',
    title: 'A monthly music-and-chai milan for elders, three years on',
    locality: 'Dharamshala, Himachal Pradesh',
    excerpt:
      'What started as a one-off ghazal evening at a tea-stall now meets every full moon, anchored by two retired teachers and a youth volunteer who plays harmonium.',
    closedAt: '2026-05-12',
  },
  {
    slug: 'sample-guwahati-river',
    categoryLabel: 'Health',
    categoryClass: 'bg-blue-100 text-blue-800',
    categorySlug: 'health',
    outcome: 'success',
    title: 'A walk along the Brahmaputra surfaced a water-quality petition',
    locality: 'Guwahati, Assam',
    excerpt:
      'Twenty residents joined a riverside walk. Photos and water samples from that morning became the evidence pack for a complaint that the PCB acted on within six weeks.',
    closedAt: '2026-02-19',
  },
  {
    slug: 'sample-mumbai-sewer',
    categoryLabel: 'Sanitation',
    categoryClass: 'bg-teal-100 text-teal-800',
    categorySlug: 'sanitation',
    outcome: 'in_progress',
    title: 'Ward 36 residents pinned down a chronic sewer overflow',
    locality: 'Mumbai, Maharashtra',
    excerpt:
      'Four monsoons in, a single Saturday survey produced 18 geo-tagged photographs and a meeting with the ward officer. Repairs are scheduled for the dry season.',
    closedAt: '2026-04-30',
  },
  {
    slug: 'sample-jaipur-stray-feeding',
    categoryLabel: 'Community',
    categoryClass: 'bg-amber-100 text-amber-800',
    categorySlug: 'other',
    outcome: 'abandoned',
    title: 'A street-dog feeding rota stalled after a neighbourhood split',
    locality: 'Jaipur, Rajasthan',
    excerpt:
      'A volunteer-led feeding schedule paused after disagreement on placement of bowls. Documented for the next attempt — what went wrong matters as much as what worked.',
    closedAt: '2026-01-15',
  },
];
