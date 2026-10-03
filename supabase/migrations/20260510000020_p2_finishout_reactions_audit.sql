-- =============================================================================
-- P2.0 finish-out: reactions backfill audit row in seed_runs
--
-- Closes the §13 promise from p2.0-foundations.md:
--   "Reactions backfill data-loss: down rows have nowhere to go.
--    Mitigation: Hard rule 8 + zero shipped users; explicit DELETE in
--    migration with row-count logged to migration `seed_runs`."
--
-- The original 20260428000010_p2_foundations migration ran the up→like
-- migration and the down DELETE without logging counts. The deleted
-- rows are not recoverable. What we CAN do is:
--   1. Verify the post-migration state is clean
--      (no kind='up' or kind='down' rows remain).
--   2. Capture the current kind distribution as a forensic baseline in
--      `seed_runs` for future audits.
--
-- Branch: p2.0/finishout-reactions-audit
-- Slot:   20260510000020
-- Apply to: SevaPremi-Test first, then SevaPremi-Live.
--
-- Plan: .claude/plans/p2.0-finishout.md  PR 4.
-- =============================================================================

do $$
declare
  v_total       int;
  v_like        int;
  v_verify      int;
  v_save        int;
  v_share       int;
  v_up          int;
  v_down        int;
  v_other_kinds text;
  v_summary     text;
begin
  select count(*) into v_total  from public.post_reactions;
  select count(*) into v_like   from public.post_reactions where kind = 'like';
  select count(*) into v_verify from public.post_reactions where kind = 'verify';
  select count(*) into v_save   from public.post_reactions where kind = 'save';
  select count(*) into v_share  from public.post_reactions where kind = 'share';

  -- Both should be 0: the CHECK constraint blocks new inserts and the
  -- p2_foundations migration deleted the historical rows. If either is
  -- non-zero, the cleanup leaked and we want to find out NOW.
  select count(*) into v_up   from public.post_reactions where kind = 'up';
  select count(*) into v_down from public.post_reactions where kind = 'down';

  if v_up > 0 or v_down > 0 then
    raise exception
      'reactions cleanup leaked: % up rows and % down rows remain. '
      'Expected 0 of each after p2_foundations migration. '
      'Investigate before proceeding.',
      v_up, v_down;
  end if;

  -- Anything not in the canonical set would also be a leak (e.g. an
  -- unforeseen kind that bypassed the CHECK). Surface as a notice for
  -- the migration log without aborting.
  select string_agg(distinct kind, ', ') into v_other_kinds
    from public.post_reactions
    where kind not in ('like','verify','save','share');

  if v_other_kinds is not null then
    raise notice 'reactions audit: unexpected kinds found: %', v_other_kinds;
  end if;

  v_summary := format(
    'reactions audit %s: total=%s like=%s verify=%s save=%s share=%s '
    '(up=0, down=0 confirmed). Original p2_foundations delete counts '
    'unrecoverable; this row is the forensic baseline going forward.',
    to_char(now() at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI IST'),
    v_total, v_like, v_verify, v_save, v_share
  );

  raise notice '%', v_summary;

  insert into public.seed_runs (seed_name, ran_at, ran_by, row_count)
  values (
    'p2_0_finishout_reactions_backfill_audit',
    now(),
    v_summary,
    v_total
  )
  on conflict (seed_name) do update
    set ran_at    = excluded.ran_at,
        ran_by    = excluded.ran_by,
        row_count = excluded.row_count;
end$$;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
