-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
-- Cluster 14 · Support & Grievance

--------------------------------------------------------------------------------
-- support_tickets
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL,
  kind        text NOT NULL
                CHECK (kind IN (
                  'bug_report','feature_request','account',
                  'content_dispute','moderation_appeal','other'
                )),
  subject     text NOT NULL CHECK (char_length(subject) BETWEEN 3 AND 256),
  body        text NOT NULL CHECK (char_length(body) BETWEEN 10 AND 8000),
  entity_type text CHECK (char_length(entity_type) BETWEEN 1 AND 64),
  entity_id   uuid,
  priority    text NOT NULL DEFAULT 'normal'
                CHECK (priority IN ('low','normal','high','critical')),
  status      text NOT NULL DEFAULT 'open'
                CHECK (status IN (
                  'open','in_progress','waiting_reporter','resolved','closed'
                )),
  assigned_to uuid,
  resolved_at timestamptz,
  closed_at   timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS support_tickets_reporter_idx ON public.support_tickets (reporter_id);
CREATE INDEX IF NOT EXISTS support_tickets_status_idx   ON public.support_tickets (status);
CREATE INDEX IF NOT EXISTS support_tickets_assigned_idx ON public.support_tickets (assigned_to);

CREATE TRIGGER set_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMENT ON TABLE public.support_tickets IS 'User support and grievance tickets.';

-- RLS
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Reporter can read their own tickets
CREATE POLICY "support_tickets_select_owner"
  ON public.support_tickets FOR SELECT
  USING (reporter_id = auth.uid());

-- Service role reads all (admin dashboard)
CREATE POLICY "support_tickets_select_svc"
  ON public.support_tickets FOR SELECT
  TO service_role
  USING (true);

-- Authenticated users can file tickets
CREATE POLICY "support_tickets_insert_auth"
  ON public.support_tickets FOR INSERT
  TO authenticated
  WITH CHECK (reporter_id = auth.uid());

-- Service role updates (assignment, status changes)
CREATE POLICY "support_tickets_update_svc"
  ON public.support_tickets FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

--------------------------------------------------------------------------------
-- support_ticket_messages — append-only threaded replies
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.support_ticket_messages (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id   uuid NOT NULL,
  author_id   uuid NOT NULL,
  body        text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 8000),
  is_internal boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
  -- Append-only — no updated_at
);

CREATE INDEX IF NOT EXISTS support_ticket_messages_ticket_idx
  ON public.support_ticket_messages (ticket_id);

COMMENT ON TABLE public.support_ticket_messages IS
  'Append-only threaded replies on support tickets. is_internal = staff-only note.';

-- RLS
ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;

-- Reporter can read non-internal messages on their tickets
CREATE POLICY "support_msg_select_owner"
  ON public.support_ticket_messages FOR SELECT
  USING (
    is_internal = false
    AND EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = ticket_id AND st.reporter_id = auth.uid()
    )
  );

-- Service role reads all (including internal)
CREATE POLICY "support_msg_select_svc"
  ON public.support_ticket_messages FOR SELECT
  TO service_role
  USING (true);

-- Authenticated users can post to their own ticket (non-internal)
CREATE POLICY "support_msg_insert_auth"
  ON public.support_ticket_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    is_internal = false
    AND author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = ticket_id AND st.reporter_id = auth.uid()
        AND st.status NOT IN ('resolved','closed')
    )
  );

-- Service role inserts (staff replies, internal notes)
CREATE POLICY "support_msg_insert_svc"
  ON public.support_ticket_messages FOR INSERT
  TO service_role
  WITH CHECK (true);

-- No UPDATE / DELETE — append-only
