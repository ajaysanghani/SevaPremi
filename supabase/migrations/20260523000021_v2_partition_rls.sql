-- =============================================================================
-- v2 Schema-Freeze · Partition RLS fix
-- Slot: 20260523000021
-- HR7 waiver applies (same clean-slate cutover).
--
-- Postgres requires ENABLE ROW LEVEL SECURITY on each child partition
-- explicitly; it is not inherited from the parent. Policies ARE inherited,
-- so only the ENABLE statement is needed per child.
--
-- Covers: ai_interactions_*, audit_log_*, share_events_* monthly partitions
-- =============================================================================

-- ai_interactions partitions
ALTER TABLE public.ai_interactions_2026_05 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_interactions_2026_06 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_interactions_2026_07 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_interactions_2026_08 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_interactions_2026_09 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_interactions_2026_10 ENABLE ROW LEVEL SECURITY;

-- audit_log partitions
ALTER TABLE public.audit_log_2026_05 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log_2026_06 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log_2026_07 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log_2026_08 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log_2026_09 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log_2026_10 ENABLE ROW LEVEL SECURITY;

-- share_events partitions
ALTER TABLE public.share_events_2026_05 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_events_2026_06 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_events_2026_07 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_events_2026_08 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_events_2026_09 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.share_events_2026_10 ENABLE ROW LEVEL SECURITY;
