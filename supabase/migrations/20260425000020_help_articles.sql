-- =============================================================================
-- P1.7.0: help_articles table + RLS
-- Branch: p1.7/help-articles-schema
-- Apply to: SevaPremi-Test first, then SevaPremi-Live
-- =============================================================================
-- Plan: .claude/plans/p1.7.0-help-articles-schema.md
-- North-star position: foundational — every later phase uses <HelpAnchor>

-- ---------------------------------------------------------------------------
-- help_articles  (one row per slug + locale; editorial-authored, public-read)
-- ---------------------------------------------------------------------------
create table public.help_articles (
  slug          text        not null,
  locale        text        not null,
  title         text        not null,
  summary_md    text        not null,
  body_md       text        not null,
  persona_tags  text[]      not null default '{}',
  related_slugs text[]      not null default '{}',
  video_url     text,
  published_at  timestamptz,
  updated_by    uuid        references public.profiles(id),
  updated_at    timestamptz not null default now(),
  primary key (slug, locale),
  constraint help_articles_summary_length
    check (char_length(summary_md) <= 240),
  constraint help_articles_locale_format
    check (locale ~ '^[a-z]{2}(-[A-Z]{2})?$')
);

-- FTS: powers /help search
create index help_articles_fts_idx on public.help_articles
  using gin (
    to_tsvector('english', title || ' ' || summary_md || ' ' || body_md)
  );

-- ordered listing per locale
create index help_articles_published_idx on public.help_articles (locale, published_at);

-- persona-shaped home tiles
create index help_articles_persona_idx on public.help_articles using gin (persona_tags);

-- ---------------------------------------------------------------------------
-- TRIGGER: keep updated_at fresh (reuses set_updated_at from migration 000001)
-- ---------------------------------------------------------------------------
create trigger help_articles_set_updated_at
before update on public.help_articles
for each row execute function public.set_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================
alter table public.help_articles enable row level security;

-- Public (anon + authenticated): published articles only
create policy help_articles_select_public on public.help_articles
  for select
  using (published_at is not null and published_at <= now());

-- Editorial / content_admin: see all rows including drafts
create policy help_articles_select_editorial on public.help_articles
  for select
  using (public.is_editorial() or public.is_content_admin());

-- Editorial / content_admin: insert
create policy help_articles_insert on public.help_articles
  for insert to authenticated
  with check (public.is_editorial() or public.is_content_admin());

-- Editorial / content_admin: update
create policy help_articles_update on public.help_articles
  for update to authenticated
  using  (public.is_editorial() or public.is_content_admin())
  with check (public.is_editorial() or public.is_content_admin());

-- Editorial / content_admin: delete
create policy help_articles_delete on public.help_articles
  for delete to authenticated
  using (public.is_editorial() or public.is_content_admin());

-- No public writes. Service-role (seeds) bypasses RLS by design.
