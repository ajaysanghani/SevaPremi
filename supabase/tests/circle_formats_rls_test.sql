-- pgTAP test: circle_formats RLS is correctly restrictive (P3.11 · ADR 013).
-- Run with: supabase test db
--
-- Covers:
--   1. anon can SELECT an active, non-deleted format
--   2. NEGATIVE: anon CANNOT see a draft format (RLS hides it)
--   3. NEGATIVE: anon cannot INSERT a format
--   4. NEGATIVE: a non-moderator authenticated user cannot INSERT a format
--      (catalog is moderator-governed via can_moderate())

begin;

create extension if not exists pgtap with schema extensions;

select plan(4);

-- Seed (runs as the test superuser → bypasses RLS): one active, one draft.
insert into public.circle_formats (id, slug, unit, name, status, created_by)
values
  ('cf000000-0000-0000-0000-0000000000a1', 'test-reading-circle', 'sevamilan',
   'Test Reading Circle', 'active',
   '11111111-1111-1111-1111-111111111111'),
  ('cf000000-0000-0000-0000-0000000000a2', 'test-draft-format', 'swavikas',
   'Test Draft Format', 'draft',
   '11111111-1111-1111-1111-111111111111');

-- 1. anon CAN SELECT the active format
set local role anon;
select is(
  (select name from public.circle_formats
   where slug = 'test-reading-circle'),
  'Test Reading Circle',
  'anon CAN select an active format'
);

-- 2. NEGATIVE: anon CANNOT see the draft format
select is(
  (select count(*)::int from public.circle_formats
   where slug = 'test-draft-format'),
  0,
  'NEGATIVE: anon cannot see a draft format'
);

-- 3. NEGATIVE: anon BLOCKED from INSERT
select throws_ok(
  $$ insert into public.circle_formats (slug, unit, name, created_by)
     values ('anon-hack', 'sevamilan', 'Hack',
             '11111111-1111-1111-1111-111111111111') $$,
  '42501',
  null,
  'NEGATIVE: anon is BLOCKED from INSERT on circle_formats'
);
reset role;

-- 4. NEGATIVE: a plain authenticated (non-moderator) user cannot INSERT
set local role authenticated;
set local "request.jwt.claim.sub" to '22222222-2222-2222-2222-222222222222';
select throws_ok(
  $$ insert into public.circle_formats (slug, unit, name, created_by)
     values ('member-hack', 'sevamilan', 'Hack',
             '22222222-2222-2222-2222-222222222222') $$,
  '42501',
  null,
  'NEGATIVE: a non-moderator authenticated user is BLOCKED from INSERT'
);
reset role;

select * from finish();
rollback;
