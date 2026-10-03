-- P4.15: drop the internal `editorial-template-` prefix from the editorial
-- Solution Blueprint slugs so public URLs match the clean marketplace slug
-- style (community-water-atm, ...). Old URLs 308 via next.config.ts
-- redirects shipped in the same PR; the editorial-solutions seed now writes
-- the clean slugs.
--
-- Data-only (no schema change; v2 freeze untouched). Idempotent: after the
-- first run no slug matches the LIKE pattern. The five target slugs were
-- verified free on Test and Live before this shipped; the NOT EXISTS guard
-- turns any future collision into a skip instead of a unique-violation
-- failure mid-deploy.

update public.content c
set slug = substring(c.slug from char_length('editorial-template-') + 1)
where c.type = 'solution_blueprint'
  and c.slug like 'editorial-template-%'
  and not exists (
    select 1
    from public.content other
    where other.slug = substring(c.slug from char_length('editorial-template-') + 1)
  );
