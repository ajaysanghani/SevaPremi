export type HelpArticleSummary = {
  slug: string;
  title: string;
  summary_md: string;
  persona_tags?: string[];
};

export type GlossaryTerm = {
  termKey: string;
  label: string;
  slug?: string;
  summary: string;
  stage: 'available' | 'coming-soon';
};

type GlossaryTermSeed = {
  termKey: string;
  slug?: string;
  initialStage: 'available' | 'coming-soon';
};

export const PLATFORM_GLOSSARY_TERMS: GlossaryTermSeed[] = [
  { termKey: 'actionCircle', initialStage: 'coming-soon' },
  { termKey: 'authorityBadge', initialStage: 'coming-soon' },
  { termKey: 'beneficiary', initialStage: 'coming-soon' },
  { termKey: 'category', slug: 'category', initialStage: 'available' },
  { termKey: 'changeleader', initialStage: 'coming-soon' },
  { termKey: 'ctaEngine', initialStage: 'coming-soon' },
  { termKey: 'domainExpert', initialStage: 'coming-soon' },
  { termKey: 'donationReferral', initialStage: 'coming-soon' },
  { termKey: 'editorial', slug: 'editorial', initialStage: 'available' },
  { termKey: 'endorse', initialStage: 'coming-soon' },
  { termKey: 'failureStory', initialStage: 'coming-soon' },
  { termKey: 'flag', slug: 'flag', initialStage: 'available' },
  { termKey: 'idea', slug: 'idea', initialStage: 'available' },
  { termKey: 'inspiration', initialStage: 'coming-soon' },
  { termKey: 'like', slug: 'like', initialStage: 'available' },
  { termKey: 'locality', slug: 'locality', initialStage: 'available' },
  { termKey: 'matchingEngine', initialStage: 'coming-soon' },
  { termKey: 'missionCircle', initialStage: 'coming-soon' },
  { termKey: 'moderation', slug: 'moderation', initialStage: 'available' },
  { termKey: 'nonCustody', initialStage: 'coming-soon' },
  { termKey: 'problem', slug: 'problem', initialStage: 'available' },
  { termKey: 'save', slug: 'save', initialStage: 'available' },
  { termKey: 'share', slug: 'share', initialStage: 'available' },
  { termKey: 'solutionBlueprint', slug: 'solution', initialStage: 'available' },
  { termKey: 'stakeholder', slug: 'stakeholder', initialStage: 'available' },
  { termKey: 'stakeholderRep', initialStage: 'coming-soon' },
  { termKey: 'subproject', initialStage: 'coming-soon' },
  { termKey: 'successStory', initialStage: 'coming-soon' },
  { termKey: 'tag', slug: 'tag', initialStage: 'available' },
  { termKey: 'trustEngine', initialStage: 'coming-soon' },
  { termKey: 'verify', slug: 'verify', initialStage: 'available' },
  { termKey: 'viewCount', slug: 'view-count', initialStage: 'available' },
];

const ARTICLE_SLUG_TO_TERM_KEY: Record<string, string> = Object.fromEntries(
  PLATFORM_GLOSSARY_TERMS.filter((seed) => seed.slug).map((seed) => [
    seed.slug as string,
    seed.termKey,
  ]),
);

export type HelpTranslator = (key: string) => string;

export function buildGlossaryEntries(
  articles: HelpArticleSummary[],
  t: HelpTranslator,
): GlossaryTerm[] {
  const articlesBySlug = new Map(articles.map((a) => [a.slug, a]));
  const knownSlugs = new Set(
    PLATFORM_GLOSSARY_TERMS.map((seed) => seed.slug).filter((slug): slug is string =>
      Boolean(slug),
    ),
  );

  const platformEntries: GlossaryTerm[] = PLATFORM_GLOSSARY_TERMS.map((seed) => {
    const article = seed.slug ? articlesBySlug.get(seed.slug) : undefined;
    return {
      termKey: seed.termKey,
      label: t(`terms.${seed.termKey}.label`),
      slug: seed.slug,
      summary: article?.summary_md ?? t(`terms.${seed.termKey}.summary`),
      stage: article ? 'available' : seed.initialStage,
    };
  });

  const extraArticleEntries: GlossaryTerm[] = articles
    .filter((article) => !knownSlugs.has(article.slug))
    .map((article) => ({
      termKey: ARTICLE_SLUG_TO_TERM_KEY[article.slug] ?? article.slug,
      label: normaliseQuestionTitle(article.title),
      slug: article.slug,
      summary: article.summary_md,
      stage: 'available' as const,
    }));

  return [...platformEntries, ...extraArticleEntries].sort((a, b) =>
    a.label.localeCompare(b.label),
  );
}

export function slugifyTerm(label: string) {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function normaliseQuestionTitle(title: string) {
  return title
    .replace(/^What is an? /, '')
    .replace(/^What does /, '')
    .replace(/^Who is /, '')
    .replace(/\?$/, '')
    .replace(/ do$/, '');
}
