-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
-- Cluster 12 · SevaLeaders

--------------------------------------------------------------------------------
-- sevaleader_profiles — nightly-computed SevaLeader projection
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sevaleader_profiles (
  profile_id         uuid PRIMARY KEY NOT NULL,
  sevaleader_kinds   text[]   NOT NULL DEFAULT '{}',
  solutions_authored integer  NOT NULL DEFAULT 0 CHECK (solutions_authored >= 0),
  circles_led        integer  NOT NULL DEFAULT 0 CHECK (circles_led >= 0),
  domains            text[]   NOT NULL DEFAULT '{}',
  score              numeric(10,4) NOT NULL DEFAULT 0,
  formula_version    integer  NOT NULL DEFAULT 1 CHECK (formula_version >= 1),
  last_computed_at   timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_sevaleader_profiles_updated_at
  BEFORE UPDATE ON public.sevaleader_profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMENT ON TABLE public.sevaleader_profiles IS
  'Nightly-computed SevaLeader projection. Written only by service role (pg_cron job).';

-- RLS
ALTER TABLE public.sevaleader_profiles ENABLE ROW LEVEL SECURITY;

-- Anyone can read the computed projection
CREATE POLICY "sevaleader_select_public"
  ON public.sevaleader_profiles FOR SELECT
  USING (true);

-- Only service role may write (nightly compute job)
CREATE POLICY "sevaleader_insert_svc"
  ON public.sevaleader_profiles FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "sevaleader_update_svc"
  ON public.sevaleader_profiles FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);
