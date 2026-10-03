-- P4.8 unit rebrand — rewrite old brand names that live as DATA in Live rows.
--
-- The P4.8 rebrand (PR #207) renamed brand names in CODE, but seeded content
-- already inserted into Live is not touched by idempotent seeds
-- (ON CONFLICT DO NOTHING). This backfills the display text so the help centre
-- and pilot commerce rows read the new names.
--
--   SevaMilan / Seva Milan  ->  Sneh Milan
--   SevaShop  / Seva Shop    ->  Sahayog Bazaar
--   SwaVikas  / Swa Vikas    ->  Samaj Vikas
--
-- DATA-ONLY: no schema/policy change, so no RLS delta. Idempotent — the nested
-- regexp_replace() is a no-op once the old tokens are gone, so it is safe to
-- re-run. Touches DISPLAY columns ONLY; slugs, locale, persona_tags,
-- related_slugs, unit discriminators and entity_type values are left untouched
-- (they remain opaque internal codes, per the P4.8 decision to keep the
-- physical schema unchanged).

-- Help centre articles (title / summary / body).
update public.help_articles
set
  title = regexp_replace(regexp_replace(regexp_replace(
    title,
    'SevaMilan|Seva Milan', 'Sneh Milan', 'g'),
    'SevaShop|Seva Shop', 'Sahayog Bazaar', 'g'),
    'SwaVikas|Swa Vikas', 'Samaj Vikas', 'g'),
  summary_md = regexp_replace(regexp_replace(regexp_replace(
    summary_md,
    'SevaMilan|Seva Milan', 'Sneh Milan', 'g'),
    'SevaShop|Seva Shop', 'Sahayog Bazaar', 'g'),
    'SwaVikas|Swa Vikas', 'Samaj Vikas', 'g'),
  body_md = regexp_replace(regexp_replace(regexp_replace(
    body_md,
    'SevaMilan|Seva Milan', 'Sneh Milan', 'g'),
    'SevaShop|Seva Shop', 'Sahayog Bazaar', 'g'),
    'SwaVikas|Swa Vikas', 'Samaj Vikas', 'g')
where
  (title || ' ' || summary_md || ' ' || body_md)
    ~ 'SevaMilan|Seva Milan|SevaShop|Seva Shop|SwaVikas|Swa Vikas';

-- Pilot merchant copy (display_name / description / eco credentials).
update public.merchants
set
  display_name = regexp_replace(regexp_replace(regexp_replace(
    display_name,
    'SevaMilan|Seva Milan', 'Sneh Milan', 'g'),
    'SevaShop|Seva Shop', 'Sahayog Bazaar', 'g'),
    'SwaVikas|Swa Vikas', 'Samaj Vikas', 'g'),
  description_md = regexp_replace(regexp_replace(regexp_replace(
    description_md,
    'SevaMilan|Seva Milan', 'Sneh Milan', 'g'),
    'SevaShop|Seva Shop', 'Sahayog Bazaar', 'g'),
    'SwaVikas|Swa Vikas', 'Samaj Vikas', 'g'),
  eco_credentials = regexp_replace(regexp_replace(regexp_replace(
    eco_credentials,
    'SevaMilan|Seva Milan', 'Sneh Milan', 'g'),
    'SevaShop|Seva Shop', 'Sahayog Bazaar', 'g'),
    'SwaVikas|Swa Vikas', 'Samaj Vikas', 'g')
where
  (coalesce(display_name, '') || ' ' || coalesce(description_md, '') || ' ' || coalesce(eco_credentials, ''))
    ~ 'SevaMilan|Seva Milan|SevaShop|Seva Shop|SwaVikas|Swa Vikas';
