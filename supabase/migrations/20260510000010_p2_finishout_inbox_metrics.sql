-- =============================================================================
-- P2.0 finish-out: editorial_inbox_metrics_30d
--
-- Per-surface health metrics for the Editorial Inbox over the last 30 days.
-- Closes the §14.2 launch-traction items (#1, #2, #4) by making MTTR,
-- accept-rate, and cost-per-accept measurable.
--
-- Branch: p2.0/finishout
-- Slot:   20260510000010
-- Apply to: SevaPremi-Test first, then SevaPremi-Live (CLI only).
--
-- Plan: .claude/plans/p2.0-finishout.md  PR 1.
--
-- Why a view (not a function): aggregations only, no parameters, callers
-- only need to SELECT. `security_invoker = true` means the view inherits
-- ai_suggestions RLS — non-editorial users see zero rows.
-- =============================================================================

create or replace view public.editorial_inbox_metrics_30d
with (security_invoker = true) as
select
  s.surface,

  -- volume
  count(*) filter (where s.created_at >= now() - interval '30 days') as suggestions_30d,
  count(*) filter (where s.status = 'pending')                       as pending_now,
  count(*) filter (where s.status = 'accepted'
                     and s.decided_at >= now() - interval '30 days') as accepted_30d,
  count(*) filter (where s.status = 'rejected'
                     and s.decided_at >= now() - interval '30 days') as rejected_30d,

  -- accept rate over decided suggestions in window (pending excluded)
  case
    when count(*) filter (where s.status in ('accepted','rejected')
                            and s.decided_at >= now() - interval '30 days') = 0
      then null
    else round(
      100.0
      * count(*) filter (where s.status = 'accepted'
                           and s.decided_at >= now() - interval '30 days')
      / count(*) filter (where s.status in ('accepted','rejected')
                           and s.decided_at >= now() - interval '30 days'),
      1
    )
  end as accept_rate_pct,

  -- p50 / p90 latency, in minutes, from suggestion creation to decision
  percentile_cont(0.5) within group (
    order by extract(epoch from (s.decided_at - s.created_at)) / 60.0
  ) filter (where s.decided_at is not null
              and s.decided_at >= now() - interval '30 days') as p50_latency_min,

  percentile_cont(0.9) within group (
    order by extract(epoch from (s.decided_at - s.created_at)) / 60.0
  ) filter (where s.decided_at is not null
              and s.decided_at >= now() - interval '30 days') as p90_latency_min,

  -- cost economics: total cost in window, plus per-accept ratio
  sum(s.cost_usd) filter (where s.created_at >= now() - interval '30 days') as total_cost_usd_30d,
  case
    when count(*) filter (where s.status = 'accepted'
                            and s.decided_at >= now() - interval '30 days') = 0
      then null
    else round(
      coalesce(
        sum(s.cost_usd) filter (where s.status = 'accepted'
                                  and s.decided_at >= now() - interval '30 days'),
        0
      )
      / count(*) filter (where s.status = 'accepted'
                           and s.decided_at >= now() - interval '30 days'),
      4
    )
  end as cost_per_accept_usd

from public.ai_suggestions s
group by s.surface;

comment on view public.editorial_inbox_metrics_30d is
  'P2.0 finish-out (10 May 2026): per-surface inbox health for the last 30 days. '
  'security_invoker=true — inherits ai_suggestions RLS (editorial-only).';

-- Authenticated callers may read; RLS on the underlying ai_suggestions
-- restricts non-editorial users to zero rows. Anon has no grant — the
-- view never appears on a public surface.
grant select on public.editorial_inbox_metrics_30d to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
