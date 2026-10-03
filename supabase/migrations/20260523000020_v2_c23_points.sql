-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
-- Cluster 23 · Points, Claims & Membership Add-ons

--------------------------------------------------------------------------------
-- points_ledger — append-only; not a financial instrument
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.points_ledger (
  id            uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id    uuid    NOT NULL,
  delta         integer NOT NULL CHECK (delta <> 0),
  balance_after integer NOT NULL,
  reason        text    NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 256),
  source_type   text    CHECK (char_length(source_type) BETWEEN 1 AND 64),
  source_id     uuid,
  awarded_by    uuid,
  expires_at    timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
  -- Append-only — no updated_at
);

CREATE INDEX IF NOT EXISTS points_ledger_profile_idx
  ON public.points_ledger (profile_id);
CREATE INDEX IF NOT EXISTS points_ledger_expiry_idx
  ON public.points_ledger (expires_at)
  WHERE expires_at IS NOT NULL;

COMMENT ON TABLE public.points_ledger IS
  'Append-only points ledger. Not a financial instrument. Drives gamification and Saathi tier.';

ALTER TABLE public.points_ledger ENABLE ROW LEVEL SECURITY;

-- Owner can read their own ledger
CREATE POLICY "points_ledger_select_owner"
  ON public.points_ledger FOR SELECT
  USING (profile_id = auth.uid());

-- Service role reads all (nightly compute, leaderboards)
CREATE POLICY "points_ledger_select_svc"
  ON public.points_ledger FOR SELECT
  TO service_role USING (true);

-- Only service role inserts (points pipeline)
CREATE POLICY "points_ledger_insert_svc"
  ON public.points_ledger FOR INSERT
  TO service_role WITH CHECK (true);

-- No UPDATE / DELETE — append-only

--------------------------------------------------------------------------------
-- claims — member-asserted contributions awaiting editorial verification
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.claims (
  id               uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  claimant_id      uuid    NOT NULL,
  kind             text    NOT NULL
                     CHECK (kind IN (
                       'seva_hours','mission_contribution','community_event',
                       'training','mentoring','other'
                     )),
  entity_type      text    CHECK (char_length(entity_type) BETWEEN 1 AND 64),
  entity_id        uuid,
  description      text    NOT NULL CHECK (char_length(description) BETWEEN 10 AND 4000),
  evidence_url     text    CHECK (char_length(evidence_url) <= 2048),
  points_requested integer CHECK (points_requested >= 0),
  status           text    NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','approved','rejected','needs_more_info')),
  reviewed_by      uuid,
  reviewed_at      timestamptz,
  rejection_reason text,
  points_awarded   integer CHECK (points_awarded >= 0),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS claims_claimant_idx ON public.claims (claimant_id);
CREATE INDEX IF NOT EXISTS claims_status_idx   ON public.claims (status);

CREATE TRIGGER set_claims_updated_at
  BEFORE UPDATE ON public.claims
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMENT ON TABLE public.claims IS
  'Member-asserted contributions awaiting editorial verification.';

ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;

CREATE POLICY "claims_select_owner"
  ON public.claims FOR SELECT
  USING (claimant_id = auth.uid());

CREATE POLICY "claims_select_svc"
  ON public.claims FOR SELECT
  TO service_role USING (true);

CREATE POLICY "claims_insert_auth"
  ON public.claims FOR INSERT
  TO authenticated
  WITH CHECK (claimant_id = auth.uid());

-- Only service role updates (editorial review, status transitions)
CREATE POLICY "claims_update_svc"
  ON public.claims FOR UPDATE
  TO service_role USING (true) WITH CHECK (true);

--------------------------------------------------------------------------------
-- membership_addons — one-time purchasable upgrades (append-only)
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.membership_addons (
  id             uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id     uuid    NOT NULL,
  addon_kind     text    NOT NULL
                   CHECK (addon_kind IN (
                     'extra_storage','verified_badge_boost',
                     'premium_analytics','priority_support','custom_domain'
                   )),
  price_paise    integer NOT NULL CHECK (price_paise >= 0),
  purchased_at   timestamptz NOT NULL DEFAULT now(),
  expires_at     timestamptz,
  transaction_id uuid,
  status         text    NOT NULL DEFAULT 'active'
                   CHECK (status IN ('active','expired','cancelled')),
  created_at     timestamptz NOT NULL DEFAULT now()
  -- Append-only — no updated_at
);

CREATE INDEX IF NOT EXISTS membership_addons_profile_idx
  ON public.membership_addons (profile_id);
CREATE INDEX IF NOT EXISTS membership_addons_kind_idx
  ON public.membership_addons (addon_kind);

COMMENT ON TABLE public.membership_addons IS
  'One-time purchasable membership upgrades. Append-only; cancellation = new row with status=cancelled.';

ALTER TABLE public.membership_addons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "membership_addons_select_owner"
  ON public.membership_addons FOR SELECT
  USING (profile_id = auth.uid());

CREATE POLICY "membership_addons_select_svc"
  ON public.membership_addons FOR SELECT
  TO service_role USING (true);

CREATE POLICY "membership_addons_insert_svc"
  ON public.membership_addons FOR INSERT
  TO service_role WITH CHECK (true);

-- No UPDATE / DELETE — append-only
