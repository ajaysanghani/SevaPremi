import { pgTable, uuid, text, timestamp, primaryKey } from 'drizzle-orm/pg-core';
import { profiles } from './identity';

const tstz = (col: string) => timestamp(col, { withTimezone: true });

export const helpArticles = pgTable(
  'help_articles',
  {
    slug: text('slug').notNull(),
    locale: text('locale').notNull(),
    title: text('title').notNull(),
    summaryMd: text('summary_md').notNull(),
    bodyMd: text('body_md').notNull(),
    personaTags: text('persona_tags').array().notNull().default([]),
    relatedSlugs: text('related_slugs').array().notNull().default([]),
    videoUrl: text('video_url'),
    publishedAt: tstz('published_at'),
    updatedBy: uuid('updated_by').references(() => profiles.id),
    updatedAt: tstz('updated_at').defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.slug, t.locale] })],
);

export type HelpArticle = typeof helpArticles.$inferSelect;
export type NewHelpArticle = typeof helpArticles.$inferInsert;
