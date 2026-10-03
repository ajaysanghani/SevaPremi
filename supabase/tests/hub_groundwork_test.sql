-- pgTAP: ADR 009 hub groundwork — member-add taxonomy, entity_categories,
-- app_settings RLS. One negative per new policy + the key happy paths.
--
-- Run with: supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select plan(17);

-- =============================================================================
-- SEED (as the test superuser — bypasses RLS)
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-0000000000a1', 'hub_member@test.local',
   jsonb_build_object('username', 'hub_member')),
  ('a0000000-0000-0000-0000-0000000000a2', 'hub_snoop@test.local',
   jsonb_build_object('username', 'hub_snoop'))
on conflict do nothing;

-- Editorial parent rows for member sub-adds to hang under.
insert into public.categories (id, slug, label, source)
  values ('f1000000-0000-0000-0000-000000000001', 'hubtest-parent-cat', 'Hub Test Parent', 'editorial')
  on conflict do nothing;

insert into public.localities (id, slug, layer, name, source)
  values ('f2000000-0000-0000-0000-000000000001', 'hubtest-parent-city', 'city', 'Hub Test City', 'editorial')
  on conflict do nothing;

-- A non-public app_setting to prove the public.% read gate.
insert into public.app_settings (key, value)
  values ('private.secret', '"hidden"'::jsonb)
  on conflict (key) do nothing;

-- =============================================================================
-- A · categories member-add
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'a0000000-0000-0000-0000-0000000000a1';

-- 1. NEGATIVE — member cannot insert a TOP-LEVEL category (parent_id null)
select throws_ok(
  $$ insert into public.categories (slug, label, parent_id, source, created_by)
     values ('hubtest-toplevel', 'Top Level', null, 'member', 'a0000000-0000-0000-0000-0000000000a1') $$,
  '42501',
  null,
  'member cannot create a top-level category'
);

-- 2. NEGATIVE — member cannot insert with source=editorial
select throws_ok(
  $$ insert into public.categories (slug, label, parent_id, source, created_by)
     values ('hubtest-sub-ed', 'Sub Ed', 'f1000000-0000-0000-0000-000000000001', 'editorial', 'a0000000-0000-0000-0000-0000000000a1') $$,
  '42501',
  null,
  'member cannot create a category with source=editorial'
);

-- 3. POSITIVE — member can insert a sub-category
select lives_ok(
  $$ insert into public.categories (slug, label, parent_id, source, created_by)
     values ('hubtest-sub-ok', 'Sub OK', 'f1000000-0000-0000-0000-000000000001', 'member', 'a0000000-0000-0000-0000-0000000000a1') $$,
  'member can create a sub-category (parent + source=member)'
);

-- =============================================================================
-- B · localities member-add
-- =============================================================================
-- 4. NEGATIVE — member cannot insert a locality with no parent
select throws_ok(
  $$ insert into public.localities (slug, layer, name, parent_id, is_emergent_site, source, created_by)
     values ('hubtest-noparent', 'locality', 'No Parent', null, true, 'member', 'a0000000-0000-0000-0000-0000000000a1') $$,
  '42501',
  null,
  'member cannot create a locality without a parent'
);

-- 5. NEGATIVE — member cannot insert with is_emergent_site=false
select throws_ok(
  $$ insert into public.localities (slug, layer, name, parent_id, is_emergent_site, source, created_by)
     values ('hubtest-notemergent', 'locality', 'Not Emergent', 'f2000000-0000-0000-0000-000000000001', false, 'member', 'a0000000-0000-0000-0000-0000000000a1') $$,
  '42501',
  null,
  'member-created locality must be an emergent site'
);

-- 6. POSITIVE — member can insert an emergent leaf locality
select lives_ok(
  $$ insert into public.localities (slug, layer, name, parent_id, is_emergent_site, source, created_by)
     values ('hubtest-leaf-ok', 'locality', 'Leaf OK', 'f2000000-0000-0000-0000-000000000001', true, 'member', 'a0000000-0000-0000-0000-0000000000a1') $$,
  'member can create an emergent leaf locality under a parent'
);

-- 6a. POSITIVE (P4.1 widen) — member can insert a newly-allowed settlement/
--     subdivision type (ward) — proves the ADR 016 widen actually took effect.
select lives_ok(
  $$ insert into public.localities (slug, layer, name, parent_id, is_emergent_site, source, created_by)
     values ('hubtest-ward-ok', 'ward', 'Ward OK', 'f2000000-0000-0000-0000-000000000001', true, 'member', 'a0000000-0000-0000-0000-0000000000a1') $$,
  'member can create an emergent ward (P4.1 settlement/subdivision widen)'
);

-- 6b. NEGATIVE (P4.1 widen) — member still cannot insert an administrative-
--     class layer (district) — the widen stops at settlement/subdivision;
--     official administrative/local-body units stay editorial/LGD-import-only.
select throws_ok(
  $$ insert into public.localities (slug, layer, name, parent_id, is_emergent_site, source, created_by)
     values ('hubtest-district-no', 'district', 'District No', 'f2000000-0000-0000-0000-000000000001', true, 'member', 'a0000000-0000-0000-0000-0000000000a1') $$,
  '42501',
  null,
  'member cannot mint an administrative-class locality (district)'
);

reset role;

-- =============================================================================
-- C · tags member-add
-- =============================================================================
-- 7. NEGATIVE — anon cannot insert a tag
set local role anon;
select throws_ok(
  $$ insert into public.tags (canonical_tag, status, source)
     values ('hubtest-anon-tag', 'approved', 'member') $$,
  '42501',
  null,
  'anon cannot insert a tag'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'a0000000-0000-0000-0000-0000000000a1';

-- 8. NEGATIVE — member cannot insert a tag with status != approved
select throws_ok(
  $$ insert into public.tags (canonical_tag, status, source, created_by)
     values ('hubtest-suggested', 'suggested', 'member', 'a0000000-0000-0000-0000-0000000000a1') $$,
  '42501',
  null,
  'member tag must be status=approved (live immediately)'
);

-- 9. POSITIVE — member can insert an approved member tag
select lives_ok(
  $$ insert into public.tags (canonical_tag, status, source, created_by)
     values ('hubtest-member-tag', 'approved', 'member', 'a0000000-0000-0000-0000-0000000000a1') $$,
  'member can insert an approved member tag'
);

-- =============================================================================
-- D · entity_categories
-- =============================================================================
-- 11. NEGATIVE — authenticated cannot insert with added_by != self
select throws_ok(
  $$ insert into public.entity_categories (entity_type, entity_id, category_id, added_by)
     values ('stakeholder', gen_random_uuid(), 'f1000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-0000000000a2') $$,
  '42501',
  null,
  'cannot attach a category on behalf of another user (added_by != self)'
);
reset role;

-- 10. NEGATIVE — anon cannot insert into entity_categories
set local role anon;
select throws_ok(
  $$ insert into public.entity_categories (entity_type, entity_id, category_id, added_by)
     values ('stakeholder', gen_random_uuid(), 'f1000000-0000-0000-0000-000000000001', gen_random_uuid()) $$,
  '42501',
  null,
  'anon cannot insert into entity_categories'
);

-- =============================================================================
-- E · app_settings
-- =============================================================================
-- 12. POSITIVE — anon can read a public.% key (seeded meter default)
select ok(
  exists (select 1 from public.app_settings where key = 'public.meter.enabled'),
  'anon can read a public.% app_setting'
);

-- 13. NEGATIVE — anon cannot read a non-public key
select ok(
  not exists (select 1 from public.app_settings where key = 'private.secret'),
  'anon cannot read a non-public app_setting'
);
reset role;

set local role authenticated;
set local "request.jwt.claim.sub" to 'a0000000-0000-0000-0000-0000000000a2';

-- 14. NEGATIVE — non-super-admin cannot INSERT an app_setting
select throws_ok(
  $$ insert into public.app_settings (key, value) values ('public.injected', 'true'::jsonb) $$,
  '42501',
  null,
  'non-super-admin cannot insert an app_setting'
);

-- 15. NEGATIVE — non-super-admin UPDATE of app_settings touches 0 rows (RLS)
select is(
  (with upd as (
     update public.app_settings set value = 'true'::jsonb
     where key = 'public.meter.enabled' returning 1
   ) select count(*)::int from upd),
  0,
  'non-super-admin UPDATE of app_settings touches 0 rows'
);
reset role;

select * from finish();
rollback;
