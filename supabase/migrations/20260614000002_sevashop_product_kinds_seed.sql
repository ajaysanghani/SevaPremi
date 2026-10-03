-- =============================================================================
-- P3.9.3c · SevaShop · product_kinds reference data (idempotent)
-- Branch: feat/p3.9.3c-product-catalogue
-- Apply to: Test (auto via workflow_dispatch) THEN Live (gated)
--
-- Starter eco-product taxonomy for the SevaShop catalogue facets + merchant
-- product-create dropdown. Reference data, not user content — seeded in-migration
-- (ON CONFLICT DO NOTHING) so it ships with the normal db-deploy, no run_seeds.
-- Editorial can add/deactivate kinds later via /admin (is_active toggle).
-- =============================================================================

insert into public.product_kinds (slug, label, sort_order) values
  ('khadi-handloom', 'Khadi & handloom',       10),
  ('organic-food',   'Organic food & pantry',  20),
  ('handicraft',     'Handicraft & home',      30),
  ('personal-care',  'Natural personal care',  40),
  ('plastic-free',   'Plastic-free swaps',     50),
  ('upcycled',       'Upcycled & repair',      60),
  ('farm-direct',    'Farm-direct produce',    70),
  ('eco-stationery', 'Eco stationery & gifts', 80)
on conflict (slug) do nothing;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
