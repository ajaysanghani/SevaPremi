-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
-- Cluster 13 · Saathi field network

--------------------------------------------------------------------------------
-- saathi_assignments — Mandate axis (who leads where)
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.saathi_assignments (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id           uuid NOT NULL,
  locality_id          uuid NOT NULL,
  scope_layer          text NOT NULL
                         CHECK (scope_layer IN ('village','ward','block','taluk','district')),
  role                 text NOT NULL
                         CHECK (role IN ('saathi','senior_saathi','master_saathi','cluster_saathi')),
  custody_kind         text CHECK (custody_kind IN ('primary','secondary','interim')),
  solution_category_id uuid,
  term_start           text,
  term_end             text,
  endorsed_by          uuid,
  status               text NOT NULL DEFAULT 'active'
                         CHECK (status IN ('active','inactive','suspended')),
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS saathi_assignments_profile_idx
  ON public.saathi_assignments (profile_id);
CREATE INDEX IF NOT EXISTS saathi_assignments_locality_idx
  ON public.saathi_assignments (locality_id);

CREATE TRIGGER set_saathi_assignments_updated_at
  BEFORE UPDATE ON public.saathi_assignments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMENT ON TABLE public.saathi_assignments IS
  'Mandate axis: which Saathi leads which locality at which scope. See docs/saathi-hierarchy.md.';

-- RLS
ALTER TABLE public.saathi_assignments ENABLE ROW LEVEL SECURITY;

-- Public read — assignments are displayed on locality pages
CREATE POLICY "saathi_assignments_select_public"
  ON public.saathi_assignments FOR SELECT
  USING (true);

-- Service role + moderator write (editorial grants assignments)
CREATE POLICY "saathi_assignments_insert_svc"
  ON public.saathi_assignments FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "saathi_assignments_update_svc"
  ON public.saathi_assignments FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

--------------------------------------------------------------------------------
-- seva_hours_ledger — uniform time-contribution ledger (append-only)
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seva_hours_ledger (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id         uuid NOT NULL,
  kind               text NOT NULL
                       CHECK (kind IN (
                         'training','field_visit','community_event',
                         'mentoring','admin','other'
                       )),
  hours_earned       numeric(8,2) NOT NULL
                       CHECK (hours_earned > 0),
  source_entity_type text CHECK (char_length(source_entity_type) BETWEEN 1 AND 64),
  source_entity_id   uuid,
  earned_at          timestamptz NOT NULL DEFAULT now(),
  verified_by        uuid,
  redemption_id      uuid,
  status             text NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending','verified','rejected','redeemed')),
  created_at         timestamptz NOT NULL DEFAULT now()
  -- Append-only — no updated_at
);

CREATE INDEX IF NOT EXISTS seva_hours_ledger_profile_idx
  ON public.seva_hours_ledger (profile_id);
CREATE INDEX IF NOT EXISTS seva_hours_ledger_status_idx
  ON public.seva_hours_ledger (profile_id, status);

COMMENT ON TABLE public.seva_hours_ledger IS
  'Append-only ledger of seva hours earned by all SevaPremi. Drives Saathi tier and points.';

-- RLS
ALTER TABLE public.seva_hours_ledger ENABLE ROW LEVEL SECURITY;

-- Owner can read their own ledger
CREATE POLICY "seva_hours_select_owner"
  ON public.seva_hours_ledger FOR SELECT
  USING (profile_id = auth.uid());

-- Service role reads all (nightly compute)
CREATE POLICY "seva_hours_select_svc"
  ON public.seva_hours_ledger FOR SELECT
  TO service_role
  USING (true);

-- Service role inserts (pipeline writes; no user self-insert)
CREATE POLICY "seva_hours_insert_svc"
  ON public.seva_hours_ledger FOR INSERT
  TO service_role
  WITH CHECK (true);

-- No UPDATE / DELETE — append-only ledger
