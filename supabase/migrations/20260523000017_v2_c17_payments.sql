-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
-- Cluster 17 · Payments & Membership
-- Non-custody rule (HR6): wallets/transactions = membership revenue only.
-- Donations tracked via donation_referrals (record, not hold).

--------------------------------------------------------------------------------
-- membership_tiers
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.membership_tiers (
  id             uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  slug           text    UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  name           text    NOT NULL CHECK (char_length(name) BETWEEN 2 AND 128),
  price_paise    integer NOT NULL CHECK (price_paise >= 0),
  interval_days  integer NOT NULL DEFAULT 365 CHECK (interval_days >= 1),
  features       text[]  NOT NULL DEFAULT '{}',
  is_active      boolean NOT NULL DEFAULT true,
  sort_order     integer NOT NULL DEFAULT 0,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_membership_tiers_updated_at
  BEFORE UPDATE ON public.membership_tiers
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMENT ON TABLE public.membership_tiers IS 'SevaPremi membership plan tiers.';

ALTER TABLE public.membership_tiers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "membership_tiers_select_public"
  ON public.membership_tiers FOR SELECT
  USING (true);

CREATE POLICY "membership_tiers_write_svc"
  ON public.membership_tiers FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

--------------------------------------------------------------------------------
-- wallets — one per user, SevaPremi revenue credits only
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wallets (
  id              uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id      uuid    UNIQUE NOT NULL,
  balance_paise   integer NOT NULL DEFAULT 0 CHECK (balance_paise >= 0),
  currency        text    NOT NULL DEFAULT 'INR',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_wallets_updated_at
  BEFORE UPDATE ON public.wallets
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMENT ON TABLE public.wallets IS
  'One wallet per user for SevaPremi membership revenue (not donation custody). HR6.';

ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "wallets_select_owner"
  ON public.wallets FOR SELECT
  USING (profile_id = auth.uid());

CREATE POLICY "wallets_select_svc"
  ON public.wallets FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "wallets_write_svc"
  ON public.wallets FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

--------------------------------------------------------------------------------
-- transactions — append-only ledger
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.transactions (
  id                   uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id            uuid    NOT NULL,
  kind                 text    NOT NULL
                         CHECK (kind IN (
                           'membership_payment','refund','credit','debit','adjustment'
                         )),
  amount_paise         integer NOT NULL,
  currency             text    NOT NULL DEFAULT 'INR',
  balance_after_paise  integer NOT NULL,
  reference_type       text    CHECK (char_length(reference_type) BETWEEN 1 AND 64),
  reference_id         uuid,
  gateway_order_id     text    CHECK (char_length(gateway_order_id) <= 256),
  gateway_payment_id   text    CHECK (char_length(gateway_payment_id) <= 256),
  status               text    NOT NULL DEFAULT 'pending'
                         CHECK (status IN ('pending','completed','failed','refunded','reversed')),
  failure_reason       text    CHECK (char_length(failure_reason) <= 1000),
  created_at           timestamptz NOT NULL DEFAULT now()
  -- Append-only — no updated_at
);

CREATE INDEX IF NOT EXISTS transactions_wallet_idx
  ON public.transactions (wallet_id);
CREATE INDEX IF NOT EXISTS transactions_status_idx
  ON public.transactions (status);
CREATE INDEX IF NOT EXISTS transactions_gateway_order_idx
  ON public.transactions (gateway_order_id);

COMMENT ON TABLE public.transactions IS
  'Append-only wallet ledger for SevaPremi membership revenue. HR6.';

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "transactions_select_owner"
  ON public.transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.wallets w
      WHERE w.id = wallet_id AND w.profile_id = auth.uid()
    )
  );

CREATE POLICY "transactions_select_svc"
  ON public.transactions FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "transactions_insert_svc"
  ON public.transactions FOR INSERT
  TO service_role
  WITH CHECK (true);

-- No UPDATE / DELETE — append-only

--------------------------------------------------------------------------------
-- subscriptions
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id              uuid NOT NULL,
  tier_id                 uuid NOT NULL,
  status                  text NOT NULL DEFAULT 'active'
                            CHECK (status IN (
                              'active','past_due','cancelled','expired','trialling'
                            )),
  current_period_start    timestamptz NOT NULL,
  current_period_end      timestamptz NOT NULL,
  cancelled_at            timestamptz,
  gateway_subscription_id text CHECK (char_length(gateway_subscription_id) <= 256),
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS subscriptions_profile_idx ON public.subscriptions (profile_id);
CREATE INDEX IF NOT EXISTS subscriptions_status_idx  ON public.subscriptions (status);

CREATE TRIGGER set_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMENT ON TABLE public.subscriptions IS 'Active membership plan subscriptions per user.';

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "subscriptions_select_owner"
  ON public.subscriptions FOR SELECT
  USING (profile_id = auth.uid());

CREATE POLICY "subscriptions_select_svc"
  ON public.subscriptions FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "subscriptions_write_svc"
  ON public.subscriptions FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

--------------------------------------------------------------------------------
-- donation_referrals — track (not hold) donor → NGO donations
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.donation_referrals (
  id                  uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id         uuid    NOT NULL,
  donor_id            uuid,
  ngo_stakeholder_id  uuid    NOT NULL,
  entity_type         text    CHECK (char_length(entity_type) BETWEEN 1 AND 64),
  entity_id           uuid,
  amount_paise        integer CHECK (amount_paise >= 0),
  currency            text    NOT NULL DEFAULT 'INR',
  status              text    NOT NULL DEFAULT 'referred'
                        CHECK (status IN ('referred','confirmed','disputed','cancelled')),
  confirmed_at        timestamptz,
  external_receipt_url text   CHECK (char_length(external_receipt_url) <= 2048),
  created_at          timestamptz NOT NULL DEFAULT now()
  -- Append-only — no updated_at. HR6: not custody.
);

CREATE INDEX IF NOT EXISTS donation_referrals_referrer_idx
  ON public.donation_referrals (referrer_id);
CREATE INDEX IF NOT EXISTS donation_referrals_ngo_idx
  ON public.donation_referrals (ngo_stakeholder_id);

COMMENT ON TABLE public.donation_referrals IS
  'Donation referral records. SevaPremi does NOT custody funds. HR6.';

ALTER TABLE public.donation_referrals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "donation_referrals_select_owner"
  ON public.donation_referrals FOR SELECT
  USING (referrer_id = auth.uid() OR donor_id = auth.uid());

CREATE POLICY "donation_referrals_select_svc"
  ON public.donation_referrals FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "donation_referrals_insert_auth"
  ON public.donation_referrals FOR INSERT
  TO authenticated
  WITH CHECK (referrer_id = auth.uid());

CREATE POLICY "donation_referrals_insert_svc"
  ON public.donation_referrals FOR INSERT
  TO service_role
  WITH CHECK (true);

-- No UPDATE / DELETE — append-only

--------------------------------------------------------------------------------
-- webhook_events — idempotent log of incoming gateway webhooks
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider      text NOT NULL
                  CHECK (provider IN ('razorpay','stripe','other')),
  event_id      text NOT NULL CHECK (char_length(event_id) <= 256),
  event_type    text NOT NULL CHECK (char_length(event_type) <= 128),
  payload       text NOT NULL,
  processed_at  timestamptz,
  status        text NOT NULL DEFAULT 'received'
                  CHECK (status IN ('received','processed','failed','skipped')),
  error_message text CHECK (char_length(error_message) <= 2000),
  created_at    timestamptz NOT NULL DEFAULT now()
  -- Append-only — no updated_at
);

CREATE UNIQUE INDEX IF NOT EXISTS webhook_events_event_id_idx
  ON public.webhook_events (provider, event_id);
CREATE INDEX IF NOT EXISTS webhook_events_status_idx
  ON public.webhook_events (status);

COMMENT ON TABLE public.webhook_events IS
  'Idempotent log of incoming payment gateway webhooks. Append-only.';

ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- Only service role accesses webhook events
CREATE POLICY "webhook_events_svc_all"
  ON public.webhook_events FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- affiliates, affiliate_referrals, partner_payouts are [on-ship] per migration-map 3c.
-- They will be created additively when the affiliate/partner feature ships.
