alter table public.stakeholders
  add column if not exists logo_url text;

comment on column public.stakeholders.logo_url is
  'Optional public URL for the stakeholder logo. Public-readable; not PII.';
