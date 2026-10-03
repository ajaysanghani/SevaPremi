import type { LocalityLayer, ProblemCategory } from '@sevapremi/validators';

export type CatalogueLocale = 'en' | 'ta';

export type CatalogueEntry = {
  id: string;
  layer: LocalityLayer;
  category: ProblemCategory;
  title_i18n: Partial<Record<CatalogueLocale, string>> & { en: string };
  summary_i18n?: Partial<Record<CatalogueLocale, string>>;
  severity_hint?: 1 | 2 | 3 | 4 | 5;
  default_tags?: string[];
};

export type CatalogueFile = {
  version: number;
  entries: CatalogueEntry[];
};

// Merged list item — the Problems page renders both DB rows and catalogue
// entries through one card surface, so we tag the source for downstream
// rendering & analytics.
export type CatalogueListItem = {
  source: 'catalogue';
  id: string;
  layer: LocalityLayer;
  category: ProblemCategory;
  title: string;
  summary: string;
  default_tags: string[];
  severity_hint: number;
};
