-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
-- Cluster 22 · System configuration

-- HR7 clean-slate: drop P1 tables recreated here with different schemas.
-- rate_limit_counters: P1 uses (subject_key, action, window_start) PK; v2 uses uuid PK + bucket_key.
-- rate_limit_policies: P1 uses (tier, action) unique; v2 uses action unique + different columns.
-- system_thresholds: P1 uses uuid PK; v2 uses text PK ('key').
DROP TABLE IF EXISTS public.rate_limit_counters CASCADE;
DROP TABLE IF EXISTS public.rate_limit_policies CASCADE;
DROP TABLE IF EXISTS public.system_thresholds CASCADE;

--------------------------------------------------------------------------------
-- system_config — key-value operational config
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.system_config (
  key         text PRIMARY KEY CHECK (key ~ '^[a-z0-9_.:-]+$'),
  value       text NOT NULL CHECK (char_length(value) <= 8000),
  description text,
  updated_by  uuid,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_system_config_updated_at
  BEFORE UPDATE ON public.system_config
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMENT ON TABLE public.system_config IS
  'Key-value operational configuration. Editable by super_admin only.';

ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;

-- Authenticated can read config (needed for feature flags, thresholds in UI)
CREATE POLICY "system_config_select_auth"
  ON public.system_config FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "system_config_write_svc"
  ON public.system_config FOR ALL
  TO service_role USING (true) WITH CHECK (true);

--------------------------------------------------------------------------------
-- system_thresholds — numeric thresholds
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.system_thresholds (
  key         text PRIMARY KEY CHECK (key ~ '^[a-z0-9_.:-]+$'),
  value       numeric(12,4) NOT NULL,
  unit        text CHECK (char_length(unit) <= 64),
  description text,
  updated_by  uuid,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_system_thresholds_updated_at
  BEFORE UPDATE ON public.system_thresholds
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE public.system_thresholds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "system_thresholds_select_auth"
  ON public.system_thresholds FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "system_thresholds_write_svc"
  ON public.system_thresholds FOR ALL
  TO service_role USING (true) WITH CHECK (true);

--------------------------------------------------------------------------------
-- rate_limit_policies
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rate_limit_policies (
  id                uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  action            text    UNIQUE NOT NULL CHECK (char_length(action) <= 128),
  window_seconds    integer NOT NULL CHECK (window_seconds >= 1),
  max_requests      integer NOT NULL CHECK (max_requests >= 1),
  burst_max_requests integer CHECK (burst_max_requests >= 1),
  description       text,
  is_active         boolean NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS rate_limit_policies_action_idx
  ON public.rate_limit_policies (action);

CREATE TRIGGER set_rate_limit_policies_updated_at
  BEFORE UPDATE ON public.rate_limit_policies
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE public.rate_limit_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rate_limit_policies_svc_all"
  ON public.rate_limit_policies FOR ALL
  TO service_role USING (true) WITH CHECK (true);

--------------------------------------------------------------------------------
-- rate_limit_counters — sliding-window; TTL-cleaned by app
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rate_limit_counters (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  action       text        NOT NULL,
  bucket_key   text        NOT NULL,
  window_start timestamptz NOT NULL,
  count        integer     NOT NULL DEFAULT 1 CHECK (count >= 0),
  expires_at   timestamptz NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS rate_limit_counters_bucket_idx
  ON public.rate_limit_counters (action, bucket_key, window_start);
CREATE INDEX IF NOT EXISTS rate_limit_counters_expiry_idx
  ON public.rate_limit_counters (expires_at);

ALTER TABLE public.rate_limit_counters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rate_limit_counters_svc_all"
  ON public.rate_limit_counters FOR ALL
  TO service_role USING (true) WITH CHECK (true);

--------------------------------------------------------------------------------
-- stage_slas — configurable SLA per problem_type × stage
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stage_slas (
  id                   uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_type         text    NOT NULL CHECK (char_length(problem_type) <= 64),
  stage                text    NOT NULL CHECK (char_length(stage) <= 64),
  warn_after_hours     integer NOT NULL CHECK (warn_after_hours >= 1),
  escalate_after_hours integer NOT NULL CHECK (escalate_after_hours >= 1),
  is_active            boolean NOT NULL DEFAULT true,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  UNIQUE (problem_type, stage)
);

CREATE INDEX IF NOT EXISTS stage_slas_problem_stage_idx
  ON public.stage_slas (problem_type, stage);

CREATE TRIGGER set_stage_slas_updated_at
  BEFORE UPDATE ON public.stage_slas
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE public.stage_slas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "stage_slas_select_auth"
  ON public.stage_slas FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "stage_slas_write_svc"
  ON public.stage_slas FOR ALL
  TO service_role USING (true) WITH CHECK (true);
