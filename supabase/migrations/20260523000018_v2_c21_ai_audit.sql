-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
-- Cluster 21 · AI, Editorial & Audit
-- ai_interactions and audit_log are partitioned by RANGE (created_at) monthly.

-- HR7 clean-slate: drop P1 tables recreated here with different schemas.
-- audit_log: P1 non-partitioned; v2 is PARTITION BY RANGE.
-- editorial_inbox first (FK → ai_suggestions); ai_interactions non-partitioned → partitioned.
DROP TABLE IF EXISTS public.audit_log CASCADE;
DROP TABLE IF EXISTS public.editorial_inbox CASCADE;
DROP TABLE IF EXISTS public.ai_interactions CASCADE;
DROP TABLE IF EXISTS public.ai_suggestions CASCADE;

--------------------------------------------------------------------------------
-- ai_suggestion_kinds
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_suggestion_kinds (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9_-]+$'),
  label       text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 128),
  description text,
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_ai_suggestion_kinds_updated_at
  BEFORE UPDATE ON public.ai_suggestion_kinds
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE public.ai_suggestion_kinds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_suggestion_kinds_select_public"
  ON public.ai_suggestion_kinds FOR SELECT USING (true);

CREATE POLICY "ai_suggestion_kinds_write_svc"
  ON public.ai_suggestion_kinds FOR ALL
  TO service_role USING (true) WITH CHECK (true);

--------------------------------------------------------------------------------
-- ai_suggestions — HR3: AI never silently writes
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_suggestions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind             text NOT NULL CHECK (char_length(kind) BETWEEN 1 AND 64),
  entity_type      text NOT NULL CHECK (char_length(entity_type) BETWEEN 1 AND 64),
  entity_id        uuid,
  proposed_data    text NOT NULL,
  confidence       numeric(5,4) CHECK (confidence BETWEEN 0 AND 1),
  reviewed_by      uuid,
  reviewed_at      timestamptz,
  status           text NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','accepted','rejected','superseded')),
  rejection_reason text,
  model_id         text CHECK (char_length(model_id) <= 128),
  prompt_version   text CHECK (char_length(prompt_version) <= 64),
  created_at       timestamptz NOT NULL DEFAULT now()
  -- Append-only — no updated_at. HR3.
);

CREATE INDEX IF NOT EXISTS ai_suggestions_entity_idx ON public.ai_suggestions (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS ai_suggestions_status_idx ON public.ai_suggestions (status);
CREATE INDEX IF NOT EXISTS ai_suggestions_kind_idx   ON public.ai_suggestions (kind);

COMMENT ON TABLE public.ai_suggestions IS
  'All AI-generated proposals. Human accept required before domain write. HR3.';

ALTER TABLE public.ai_suggestions ENABLE ROW LEVEL SECURITY;

-- Service role inserts (AI pipeline)
CREATE POLICY "ai_suggestions_insert_svc"
  ON public.ai_suggestions FOR INSERT
  TO service_role WITH CHECK (true);

-- Service role reads all (editorial review UI)
CREATE POLICY "ai_suggestions_select_svc"
  ON public.ai_suggestions FOR SELECT
  TO service_role USING (true);

-- No direct UPDATE/DELETE from user roles — status changes via svc only
-- No UPDATE / DELETE for authenticated

--------------------------------------------------------------------------------
-- editorial_inbox
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.editorial_inbox (
  id          uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  item_type   text    NOT NULL CHECK (char_length(item_type) BETWEEN 1 AND 64),
  item_id     uuid    NOT NULL,
  reason      text    NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 1000),
  priority    integer NOT NULL DEFAULT 50 CHECK (priority BETWEEN 0 AND 100),
  assigned_to uuid,
  status      text    NOT NULL DEFAULT 'queued'
                CHECK (status IN ('queued','in_review','resolved','dismissed')),
  resolved_by uuid,
  resolved_at timestamptz,
  resolution  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS editorial_inbox_item_idx
  ON public.editorial_inbox (item_type, item_id);
CREATE INDEX IF NOT EXISTS editorial_inbox_status_idx
  ON public.editorial_inbox (status);
CREATE INDEX IF NOT EXISTS editorial_inbox_priority_idx
  ON public.editorial_inbox (priority DESC);

CREATE TRIGGER set_editorial_inbox_updated_at
  BEFORE UPDATE ON public.editorial_inbox
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE public.editorial_inbox ENABLE ROW LEVEL SECURITY;

CREATE POLICY "editorial_inbox_svc_all"
  ON public.editorial_inbox FOR ALL
  TO service_role USING (true) WITH CHECK (true);

-- No user-role access to editorial inbox

--------------------------------------------------------------------------------
-- ai_interactions — partitioned by RANGE (created_at) monthly
-- Parent table only; SQL creates initial partitions below.
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_interactions (
  id             uuid        NOT NULL DEFAULT gen_random_uuid(),
  session_id     uuid,
  profile_id     uuid,
  model_id       text        NOT NULL CHECK (char_length(model_id) <= 128),
  prompt_version text        CHECK (char_length(prompt_version) <= 64),
  input_tokens   integer     CHECK (input_tokens >= 0),
  output_tokens  integer     CHECK (output_tokens >= 0),
  total_tokens   integer     CHECK (total_tokens >= 0),
  latency_ms     integer     CHECK (latency_ms >= 0),
  entity_type    text        CHECK (char_length(entity_type) BETWEEN 1 AND 64),
  entity_id      uuid,
  purpose_kind   text        NOT NULL
                   CHECK (purpose_kind IN (
                     'moderation','classification','summarisation',
                     'screening','recommendation','embedding','other'
                   )),
  status         text        NOT NULL DEFAULT 'ok'
                   CHECK (status IN ('ok','error','timeout','rate_limited')),
  error_code     text        CHECK (char_length(error_code) <= 64),
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

COMMENT ON TABLE public.ai_interactions IS
  'Append-only log of every LLM call. Partitioned monthly. Archive >12 months.';

-- Initial monthly partitions (2026-05 through 2026-10)
CREATE TABLE IF NOT EXISTS public.ai_interactions_2026_05
  PARTITION OF public.ai_interactions
  FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');

CREATE TABLE IF NOT EXISTS public.ai_interactions_2026_06
  PARTITION OF public.ai_interactions
  FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');

CREATE TABLE IF NOT EXISTS public.ai_interactions_2026_07
  PARTITION OF public.ai_interactions
  FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');

CREATE TABLE IF NOT EXISTS public.ai_interactions_2026_08
  PARTITION OF public.ai_interactions
  FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');

CREATE TABLE IF NOT EXISTS public.ai_interactions_2026_09
  PARTITION OF public.ai_interactions
  FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');

CREATE TABLE IF NOT EXISTS public.ai_interactions_2026_10
  PARTITION OF public.ai_interactions
  FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');

-- Indexes on parent (propagated to partitions)
CREATE INDEX IF NOT EXISTS ai_interactions_profile_idx
  ON public.ai_interactions (profile_id);
CREATE INDEX IF NOT EXISTS ai_interactions_kind_idx
  ON public.ai_interactions (purpose_kind);

ALTER TABLE public.ai_interactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_interactions_svc_all"
  ON public.ai_interactions FOR ALL
  TO service_role USING (true) WITH CHECK (true);

--------------------------------------------------------------------------------
-- embeddings
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.embeddings (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (char_length(entity_type) BETWEEN 1 AND 64),
  entity_id   uuid NOT NULL,
  locale      text NOT NULL DEFAULT 'en',
  model       text NOT NULL CHECK (char_length(model) <= 128),
  vector_dim  integer NOT NULL CHECK (vector_dim > 0),
  -- Store as text column; cast to vector(dim) in queries once pgvector extension is confirmed
  embedding   text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS embeddings_entity_idx
  ON public.embeddings (entity_type, entity_id, locale);

CREATE TRIGGER set_embeddings_updated_at
  BEFORE UPDATE ON public.embeddings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE public.embeddings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "embeddings_svc_all"
  ON public.embeddings FOR ALL
  TO service_role USING (true) WITH CHECK (true);

--------------------------------------------------------------------------------
-- audit_log — partitioned by RANGE (created_at) monthly
-- Trust-relevant state changes only. Archive >12 months.
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_log (
  id          uuid        NOT NULL DEFAULT gen_random_uuid(),
  entity_type text        NOT NULL CHECK (char_length(entity_type) BETWEEN 1 AND 64),
  entity_id   uuid        NOT NULL,
  action      text        NOT NULL
                CHECK (action IN (
                  'ai_accept','ai_reject','problem_stage_transition',
                  'stakeholder_committed','donation_referred',
                  'role_granted','role_revoked',
                  'badge_granted','badge_revoked',
                  'endorsement_granted','endorsement_revoked',
                  'membership_activated','membership_cancelled',
                  'content_moderated','other'
                )),
  actor_id    uuid,
  actor_kind  text        NOT NULL DEFAULT 'user'
                CHECK (actor_kind IN ('user','system','ai','service')),
  before      text,
  after       text,
  metadata    text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

COMMENT ON TABLE public.audit_log IS
  'Append-only trust-relevant state changes. Partitioned monthly. Archive >12 months.';

-- Initial monthly partitions (2026-05 through 2026-10)
CREATE TABLE IF NOT EXISTS public.audit_log_2026_05
  PARTITION OF public.audit_log
  FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');

CREATE TABLE IF NOT EXISTS public.audit_log_2026_06
  PARTITION OF public.audit_log
  FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');

CREATE TABLE IF NOT EXISTS public.audit_log_2026_07
  PARTITION OF public.audit_log
  FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');

CREATE TABLE IF NOT EXISTS public.audit_log_2026_08
  PARTITION OF public.audit_log
  FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');

CREATE TABLE IF NOT EXISTS public.audit_log_2026_09
  PARTITION OF public.audit_log
  FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');

CREATE TABLE IF NOT EXISTS public.audit_log_2026_10
  PARTITION OF public.audit_log
  FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');

-- Indexes on parent
CREATE INDEX IF NOT EXISTS audit_log_entity_idx
  ON public.audit_log (entity_type, entity_id, created_at);
CREATE INDEX IF NOT EXISTS audit_log_actor_idx
  ON public.audit_log (actor_id);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Service role writes; no direct user read of audit log (goes through admin UI)
CREATE POLICY "audit_log_svc_all"
  ON public.audit_log FOR ALL
  TO service_role USING (true) WITH CHECK (true);
