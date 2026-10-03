-- pgTAP test: P2.0 finish-out — editorial_inbox_metrics_30d view.
--
-- Run with: supabase test db
--
-- Assumes p2_foundations migration has run (ai_suggestions exists).

begin;

create extension if not exists pgtap with schema extensions;

select plan(5);

-- =============================================================================
-- SEED users + ai_suggestions rows spanning two surfaces
--   - locality_pulse: 1 accepted (60-min latency), 1 rejected (90-min)
--   - social_drafter: 1 pending
-- =============================================================================
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'fin_alice@test.local',
   jsonb_build_object('username', 'fin_alice')),
  -- editorial service-account UUID is hardcoded in is_editorial()
  ('e0000000-0000-0000-0000-000000000001', 'editorial@sevapremi.in',
   jsonb_build_object('username', 'editorial'));

-- locality_pulse: accepted suggestion, decided 60 min after creation
insert into public.ai_suggestions
  (id, surface, kind, payload_jsonb, status, model, cost_usd, created_at, decided_by, decided_at)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'locality_pulse', 'pulse_summary',
   '{}'::jsonb, 'accepted', 'haiku-4.5', 0.0010,
   now() - interval '5 days',
   'e0000000-0000-0000-0000-000000000001',
   now() - interval '5 days' + interval '60 minutes');

-- locality_pulse: rejected suggestion, decided 90 min after creation
insert into public.ai_suggestions
  (id, surface, kind, payload_jsonb, status, model, cost_usd, created_at, decided_by, decided_at)
values
  ('aaaaaaaa-0000-0000-0000-000000000002', 'locality_pulse', 'pulse_summary',
   '{}'::jsonb, 'rejected', 'haiku-4.5', 0.0010,
   now() - interval '4 days',
   'e0000000-0000-0000-0000-000000000001',
   now() - interval '4 days' + interval '90 minutes');

-- social_drafter: still pending
insert into public.ai_suggestions
  (id, surface, kind, payload_jsonb, status, model, cost_usd, created_at)
values
  ('bbbbbbbb-0000-0000-0000-000000000003', 'social_drafter', 'social_post_draft',
   '{}'::jsonb, 'pending', 'haiku-4.5', 0.0020,
   now() - interval '1 hour');

-- =============================================================================
-- TEST 1 NEGATIVE: anon has no grant on the view
-- =============================================================================
set local role anon;
select throws_ok(
  $$ select * from public.editorial_inbox_metrics_30d $$,
  '42501',
  null,
  'TEST 1 NEGATIVE: anon CANNOT select from editorial_inbox_metrics_30d (no grant)'
);
reset role;

-- =============================================================================
-- TEST 2 NEGATIVE: non-editorial authed user reads zero rows (RLS filters)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to '11111111-1111-1111-1111-111111111111';
select is(
  (select count(*)::int from public.editorial_inbox_metrics_30d),
  0,
  'TEST 2 NEGATIVE: non-editorial authed user sees 0 surface rows'
);
reset role;

-- =============================================================================
-- TEST 3 POSITIVE: editorial sees one row per surface (2 surfaces seeded)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'e0000000-0000-0000-0000-000000000001';
select is(
  (select count(*)::int from public.editorial_inbox_metrics_30d),
  2,
  'TEST 3 POSITIVE: editorial sees 2 surface rows (locality_pulse + social_drafter)'
);
reset role;

-- =============================================================================
-- TEST 4 POSITIVE: locality_pulse accept rate = 50% (1 accept of 2 decided)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'e0000000-0000-0000-0000-000000000001';
select is(
  (select accept_rate_pct from public.editorial_inbox_metrics_30d
   where surface = 'locality_pulse'),
  50.0::numeric,
  'TEST 4 POSITIVE: locality_pulse accept_rate_pct = 50.0 (1 accept of 2 decided)'
);
reset role;

-- =============================================================================
-- TEST 5 POSITIVE: locality_pulse p50 latency = 75 min
--                 (mean of 60 + 90 = 75 for two values; percentile_cont
--                  interpolates and returns 75 for p50)
-- =============================================================================
set local role authenticated;
set local "request.jwt.claim.sub" to 'e0000000-0000-0000-0000-000000000001';
select is(
  (select p50_latency_min from public.editorial_inbox_metrics_30d
   where surface = 'locality_pulse'),
  75.0::double precision,
  'TEST 5 POSITIVE: locality_pulse p50_latency_min = 75 (interp of 60 and 90)'
);
reset role;

-- =============================================================================
-- Finish
-- =============================================================================
select * from finish();
rollback;
