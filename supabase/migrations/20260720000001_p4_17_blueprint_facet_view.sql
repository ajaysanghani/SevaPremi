-- =============================================================================
-- P4.17 — blueprint_facet_view: the age × settlement facets a blueprint serves.
--
-- The three P4.17 sections (age-participation / settlement-adaptation /
-- appropriate-technology) store their content twice: `body_md` for humans and
-- `data` for machines. `data` holds `{v, intro, rows:[{text, ages[], settlements[], actor}]}`.
-- The gallery needs to answer "which blueprints have anything for a senior in a
-- village", which is a question about `data`, not about markdown.
--
-- VIEW ONLY — no new table, no new column, so this does not touch the DB v2
-- freeze and needs no ADR. `blueprint_sections.data` already existed.
--
-- A row with NO `ages` key applies to every age; likewise `settlements`. That
-- is the honest reading (an unscoped instruction is for everyone) and it means
-- the CROSS JOIN below expands unscoped rows across the full vocabulary rather
-- than dropping them.
--
-- security_invoker = true so a caller sees exactly the sections that
-- blueprint_sections RLS would show them. Grants are re-issued explicitly: a
-- CREATE VIEW without them silently breaks every public read (v2 grant rule).
-- TEST first via db-deploy; Live via workflow_dispatch.
-- =============================================================================

begin;

create or replace view public.blueprint_facet_view
with (security_invoker = true) as
with expanded as (
  select
    s.blueprint_content_id,
    -- The row's own scope when it declares one …
    coalesce(
      (
        select array_agg(a)
        from jsonb_array_elements_text(
          case when jsonb_typeof(r.row_data -> 'ages') = 'array'
               then r.row_data -> 'ages' else '[]'::jsonb end
        ) as a
      ),
      -- … otherwise the row applies to every band.
      array['kids', 'youth', 'adults', 'seniors']
    ) as ages,
    coalesce(
      (
        select array_agg(p)
        from jsonb_array_elements_text(
          case when jsonb_typeof(r.row_data -> 'settlements') = 'array'
               then r.row_data -> 'settlements' else '[]'::jsonb end
        ) as p
      ),
      array['mega-city', 'large-city', 'small-city', 'town', 'village']
    ) as settlements
  from public.blueprint_sections s
  -- Explicit table(column) alias: a bare `as x` on a scalar SRF names both the
  -- table and the column, which reads ambiguously. (The two `as a` / `as p`
  -- aliases in the scope subqueries above are that bare form — harmless there
  -- because the column reference is unambiguous, but do not copy the pattern.)
  cross join lateral jsonb_array_elements(
    case
      when jsonb_typeof(s.data -> 'rows') = 'array' then s.data -> 'rows'
      else '[]'::jsonb
    end
  ) as r(row_data)
  where s.section_key in ('age-participation', 'settlement-adaptation', 'appropriate-technology')
    -- Safe-by-construction, matching blueprint_card_view: scoped to active
    -- blueprints so no caller can surface a draft/in_review/rejected/archived
    -- one by forgetting a filter. RLS alone does not do this — anon can read
    -- a draft's sections — so without this the view is a draft-existence
    -- oracle for anyone querying it directly rather than through the gallery.
    and exists (
      select 1
      from public.solution_blueprint_details d
      where d.content_id = s.blueprint_content_id
        and d.workflow_state = 'active'
    )
    -- An author's half-saved section must not reach public gallery facets.
    and s.status = 'complete'
)
select distinct
  e.blueprint_content_id,
  a.age_band,
  p.settlement_scale
from expanded e
cross join lateral unnest(e.ages) as a(age_band)
cross join lateral unnest(e.settlements) as p(settlement_scale);

comment on view public.blueprint_facet_view is
  'P4.17: distinct (blueprint, age_band, settlement_scale) pairs derived from '
  'blueprint_sections.data->rows. Unscoped rows expand across the full '
  'vocabulary because an unscoped instruction applies to everyone.';

-- v2 grant-coverage rule: every CREATE/REPLACE VIEW re-issues its grants, or
-- public reads fail with a bare permission error that looks like an RLS bug.
grant select on public.blueprint_facet_view to anon, authenticated;

commit;
