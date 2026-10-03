-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
-- Cluster 15 · Crisis events

-- HR7 clean-slate: drop P1 crisis_events (helpline/title_i18n schema; v2 uses kind/severity/status).
DROP TABLE IF EXISTS public.crisis_events CASCADE;

--------------------------------------------------------------------------------
-- crisis_events
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crisis_events (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug           text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  kind           text NOT NULL
                   CHECK (kind IN (
                     'flood','drought','earthquake','cyclone','fire',
                     'epidemic','industrial_accident','conflict','other'
                   )),
  severity       text NOT NULL DEFAULT 'moderate'
                   CHECK (severity IN ('minor','moderate','severe','catastrophic')),
  title          text NOT NULL CHECK (char_length(title) BETWEEN 5 AND 256),
  summary        text NOT NULL CHECK (char_length(summary) BETWEEN 10 AND 4000),
  status         text NOT NULL DEFAULT 'active'
                   CHECK (status IN ('active','monitoring','contained','closed')),
  started_at     timestamptz NOT NULL,
  ended_at       timestamptz,
  affected_count integer CHECK (affected_count >= 0),
  reported_by    uuid,
  verified_by    uuid,
  verified_at    timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS crisis_events_slug_idx   ON public.crisis_events (slug);
CREATE INDEX IF NOT EXISTS crisis_events_status_idx ON public.crisis_events (status);
CREATE INDEX IF NOT EXISTS crisis_events_kind_idx   ON public.crisis_events (kind);

CREATE TRIGGER set_crisis_events_updated_at
  BEFORE UPDATE ON public.crisis_events
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMENT ON TABLE public.crisis_events IS 'Active and historical crisis events.';

-- RLS
ALTER TABLE public.crisis_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "crisis_events_select_public"
  ON public.crisis_events FOR SELECT
  USING (true);

CREATE POLICY "crisis_events_insert_svc"
  ON public.crisis_events FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "crisis_events_update_svc"
  ON public.crisis_events FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

-- crisis_affected_localities and crisis_updates are [on-ship] per migration-map Part 3b.
-- They will be created additively when the crisis detail UI feature ships.
