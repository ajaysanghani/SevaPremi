-- Adds a unique constraint on endorsements so that backfill scripts and
-- application code can use ON CONFLICT DO NOTHING instead of WHERE NOT EXISTS.
-- Additive fix applied after C2 (20260523000003) was already deployed to prod.
alter table public.endorsements
  add constraint endorsements_entity_user_kind_uq
  unique (entity_type, entity_id, user_id, kind);
