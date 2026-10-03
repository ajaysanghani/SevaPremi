-- HR7 waiver: clean-slate cutover approved 22 May 2026 (docs/runbook.md).
-- HR1 (RLS-first) and HR10 (PII) hold.
-- Cluster 11 · Certificates (shared registry)

--------------------------------------------------------------------------------
-- certificates
--------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.certificates (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind            text NOT NULL
                    CHECK (kind IN (
                      'saathi_completion','training_completion',
                      'mission_contribution','domain_expert',
                      'sevaleader','volunteer','other'
                    )),
  subject_type    text NOT NULL DEFAULT 'profile'
                    CHECK (char_length(subject_type) BETWEEN 1 AND 64),
  subject_id      uuid NOT NULL,
  source_type     text CHECK (char_length(source_type) BETWEEN 1 AND 64),
  source_id       uuid,
  serial          text UNIQUE NOT NULL
                    CHECK (char_length(serial) BETWEEN 1 AND 128),
  pdf_bucket      text CHECK (char_length(pdf_bucket) <= 128),
  pdf_key         text CHECK (char_length(pdf_key) <= 512),
  pdf_visibility  text CHECK (pdf_visibility IN ('public','owner_only','org_only')),
  pdf_sha256      text CHECK (char_length(pdf_sha256) = 64),
  verify_code     text UNIQUE NOT NULL
                    CHECK (char_length(verify_code) BETWEEN 8 AND 64),
  issued_at       timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
  -- Immutable after issue (revoke = new row). No updated_at.
);

CREATE INDEX IF NOT EXISTS certificates_verify_code_idx
  ON public.certificates (verify_code);
CREATE INDEX IF NOT EXISTS certificates_serial_idx
  ON public.certificates (serial);
CREATE INDEX IF NOT EXISTS certificates_subject_idx
  ON public.certificates (subject_type, subject_id);

COMMENT ON TABLE public.certificates IS
  'Uniform kind-discriminated certificate registry. Append-only — revoke = new row.';

-- RLS
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

-- Public verify: anyone can look up a certificate by verify_code
CREATE POLICY "cert_select_public"
  ON public.certificates FOR SELECT
  USING (true);

-- Only service role may insert (PDF generation service)
CREATE POLICY "cert_insert_svc"
  ON public.certificates FOR INSERT
  TO service_role
  WITH CHECK (true);

-- No UPDATE / DELETE — immutable table
