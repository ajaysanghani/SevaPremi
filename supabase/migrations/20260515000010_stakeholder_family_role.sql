alter table public.stakeholders
  drop constraint if exists stakeholders_role_check;

alter table public.stakeholders
  add constraint stakeholders_role_check
  check (role in
    ('govt_body','ngo','rwa','individual','media','corporate',
     'school','family','other'));

comment on constraint stakeholders_role_check on public.stakeholders is
  'Allowed values for stakeholders.role; widened in P2.12 to include family.';
