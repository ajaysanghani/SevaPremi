-- =============================================================================
-- P3.9.3a · Cluster 18 · SevaShop catalogue (DB foundation)
-- Branch: feat/p3.9.3-sevashop-catalogue
-- Apply to: SevaPremi-Test (auto on merge) THEN SevaPremi-Live (gated)
--
-- ADR 011 (Accepted 14 Jun 2026): scoped v2 freeze waiver + hard-rule-6 carve-out
-- for SevaShop custodial commerce. This migration is ADDITIVE — new tables only,
-- no existing CHECK widened, no backfill. `product` is already a polymorphic peer
-- so the catalogue inherits media/tags/categories/reactions with no CHECK change.
--
-- Tables: product_kinds, merchants, merchant_agreements, sevashop_products,
--         razorpay_linked_accounts
-- HR1 (RLS-first) holds: every table ships RLS + GRANTs here; negative tests in
-- supabase/tests/sevashop_catalogue_rls_test.sql.
-- HR10 (PII): merchant KYC PII (PAN / contact / bank) is DEFERRED to the payments
-- KYC slice (P3.9.5/.7) alongside razorpay linked-account onboarding — the
-- catalogue carries no PII columns, so anon may read approved merchants safely.
-- HR3 (AI never writes): no agent grants on these tables.
--
-- Admin gate: public.is_unit_admin('sevashop') (super_admin OR unit_admin_sevashop)
--             OR public.is_steward(). Status transitions run through SECURITY
--             DEFINER functions; guard triggers protect privileged columns.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- product_kinds — eco product taxonomy (lookup; editorial-curated)
-- ---------------------------------------------------------------------------
create table if not exists public.product_kinds (
  slug        text      primary key,
  label       text      not null,
  parent_slug text      references public.product_kinds (slug),
  sort_order  smallint  not null default 0,
  is_active   boolean   not null default true,
  created_at  timestamptz not null default now()
);

alter table public.product_kinds enable row level security;

create policy "product_kinds_public_read" on public.product_kinds
  for select using (is_active = true);

create policy "product_kinds_admin_read" on public.product_kinds
  for select using (public.is_unit_admin('sevashop') or public.is_steward());

create policy "product_kinds_admin_write" on public.product_kinds
  for all
  using (public.is_unit_admin('sevashop') or public.is_steward())
  with check (public.is_unit_admin('sevashop') or public.is_steward());

grant select on public.product_kinds to anon, authenticated;

-- ---------------------------------------------------------------------------
-- merchants — the EcoMerchant seller account
-- (No PII columns in this slice — KYC/contact deferred to the payments slice.)
-- ---------------------------------------------------------------------------
create table if not exists public.merchants (
  id               uuid      primary key default gen_random_uuid(),
  slug             text      not null unique,
  owner_profile_id uuid      not null,
  stakeholder_id   uuid,                 -- optional org backing; app-enforced (no cross-cluster FK)
  display_name     text      not null,
  description_md   text,
  eco_credentials  text,
  gstin            text,                  -- business identifier (printed on invoices; not PII)
  locality_id      uuid,
  logo_bucket      text,
  logo_key         text,
  logo_visibility  text      check (logo_visibility in ('public', 'private', 'pii')),
  status           text      not null default 'submitted'
                   check (status in ('submitted', 'under_review', 'approved', 'suspended', 'rejected')),
  verified         boolean   not null default false,
  verified_by      uuid,
  verified_at      timestamptz,
  rejected_reason  text,
  created_by       uuid      not null,
  deleted_at       timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists merchants_status_idx   on public.merchants (status, locality_id);
create index if not exists merchants_owner_idx     on public.merchants (owner_profile_id);

create trigger set_merchants_updated_at
  before update on public.merchants
  for each row execute function public.set_updated_at();

-- Guard: only admins/stewards may change status / verification / ownership.
create or replace function public.guard_merchant_protected_cols()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.status      is distinct from old.status)
  or (new.verified    is distinct from old.verified)
  or (new.verified_by is distinct from old.verified_by)
  or (new.verified_at is distinct from old.verified_at)
  or (new.owner_profile_id is distinct from old.owner_profile_id)
  then
    if not (public.is_unit_admin('sevashop') or public.is_steward()) then
      raise exception 'merchant status/verification is admin-managed (use sevashop_merchant_review)'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_merchant_protected_cols
  before update on public.merchants
  for each row execute function public.guard_merchant_protected_cols();

alter table public.merchants enable row level security;

-- Public sees approved, non-deleted merchants (no PII columns exist on this table).
create policy "merchants_public_read" on public.merchants
  for select using (status = 'approved' and deleted_at is null);

create policy "merchants_owner_read" on public.merchants
  for select using (owner_profile_id = auth.uid());

create policy "merchants_admin_read" on public.merchants
  for select using (public.is_unit_admin('sevashop') or public.is_steward());

-- Self-apply: a user creates their own merchant in 'submitted'.
create policy "merchants_owner_insert" on public.merchants
  for insert to authenticated
  with check (
    auth.uid() is not null
    and owner_profile_id = auth.uid()
    and created_by = auth.uid()
    and status = 'submitted'
    and verified = false
  );

-- Owner may edit their own profile fields; the guard trigger blocks privileged cols.
create policy "merchants_owner_update" on public.merchants
  for update to authenticated
  using (owner_profile_id = auth.uid() and deleted_at is null)
  with check (owner_profile_id = auth.uid());

grant select, insert, update on public.merchants to authenticated;
grant select on public.merchants to anon;

-- ---------------------------------------------------------------------------
-- merchant_agreements — per-merchant commercial terms (admin-managed)
-- ---------------------------------------------------------------------------
create table if not exists public.merchant_agreements (
  id                  uuid      primary key default gen_random_uuid(),
  merchant_id         uuid      not null references public.merchants (id) on delete cascade,
  terms_kind          text      not null
                      check (terms_kind in ('consignment', 'wholesale')),
  commission_pct      numeric(5, 2) not null default 0
                      check (commission_pct >= 0 and commission_pct <= 100),
  payout_cadence      text      not null default 'weekly'
                      check (payout_cadence in ('weekly', 'biweekly', 'on_sale', 'on_receipt')),
  settlement_hold_days smallint not null default 0 check (settlement_hold_days >= 0),
  effective_from      date      not null default current_date,
  effective_to        date,
  status              text      not null default 'draft'
                      check (status in ('draft', 'active', 'suspended', 'terminated')),
  signed_doc_bucket   text,
  signed_doc_key      text,
  notes               text,
  created_by          uuid      not null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists merchant_agreements_merchant_idx
  on public.merchant_agreements (merchant_id, status);

create trigger set_merchant_agreements_updated_at
  before update on public.merchant_agreements
  for each row execute function public.set_updated_at();

alter table public.merchant_agreements enable row level security;

-- Merchant owner reads their own agreements; admins read all.
create policy "merchant_agreements_owner_read" on public.merchant_agreements
  for select using (
    exists (
      select 1 from public.merchants m
      where m.id = merchant_id and m.owner_profile_id = auth.uid()
    )
  );

create policy "merchant_agreements_admin_read" on public.merchant_agreements
  for select using (public.is_unit_admin('sevashop') or public.is_steward());

-- Agreements are written by the operating team only.
create policy "merchant_agreements_admin_write" on public.merchant_agreements
  for all
  using (public.is_unit_admin('sevashop') or public.is_steward())
  with check (public.is_unit_admin('sevashop') or public.is_steward());

grant select, insert, update on public.merchant_agreements to authenticated;

-- ---------------------------------------------------------------------------
-- sevashop_products — the catalogue item (re-spec of cluster-18 sevashop_listings)
-- `product` is already a polymorphic peer → media/tags/categories/reactions for free.
-- ---------------------------------------------------------------------------
create table if not exists public.sevashop_products (
  id                  uuid      primary key default gen_random_uuid(),
  slug                text      not null unique,
  merchant_id         uuid      not null references public.merchants (id) on delete cascade,
  title               text      not null,
  description_md      text,
  product_kind_slug   text      references public.product_kinds (slug),
  primary_category_id integer,                       -- categories.id (no cross-cluster FK; app-enforced)
  price_paise         integer   not null check (price_paise >= 0),
  mrp_paise           integer   check (mrp_paise is null or mrp_paise >= 0),
  unit                text      not null default 'each',
  hsn_code            text,
  tax_rate_bps        integer   not null default 0 check (tax_rate_bps >= 0 and tax_rate_bps <= 10000),
  eco_attrs           jsonb     not null default '{}'::jsonb,
  origin_kind         text,
  fulfillment_kind    text,
  authentic_circular  boolean   not null default false,
  badge_granted_by    uuid,
  badge_granted_at    timestamptz,
  status              text      not null default 'draft'
                      check (status in ('draft', 'pending_review', 'active', 'rejected', 'archived')),
  rejected_reason     text,
  cover_bucket        text,
  cover_key           text,
  cover_visibility    text      check (cover_visibility in ('public', 'private', 'pii')),
  search_tsv          tsvector  generated always as (
                        setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
                        setweight(to_tsvector('simple', coalesce(description_md, '')), 'B')
                      ) stored,
  created_by          uuid      not null,
  deleted_at          timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists sevashop_products_status_idx
  on public.sevashop_products (status, product_kind_slug);
create index if not exists sevashop_products_merchant_idx
  on public.sevashop_products (merchant_id, status);
create index if not exists sevashop_products_search_idx
  on public.sevashop_products using gin (search_tsv);

create trigger set_sevashop_products_updated_at
  before update on public.sevashop_products
  for each row execute function public.set_updated_at();

-- Guard: badge is admin-only; owners may only move status within {draft,pending_review}.
create or replace function public.guard_sevashop_product_cols()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_is_admin boolean := public.is_unit_admin('sevashop') or public.is_steward();
begin
  if (new.authentic_circular is distinct from old.authentic_circular
      or new.badge_granted_by is distinct from old.badge_granted_by
      or new.badge_granted_at is distinct from old.badge_granted_at)
     and not v_is_admin then
    raise exception 'authentic_circular badge is admin-managed (use sevashop_product_set_badge)'
      using errcode = '42501';
  end if;

  if (new.status is distinct from old.status) and not v_is_admin then
    -- owners may submit / withdraw / unpublish, never self-publish or self-reject
    if not (old.status in ('draft', 'pending_review', 'active')
            and new.status in ('draft', 'pending_review')) then
      raise exception 'product publish/reject is admin-managed (use sevashop_product_moderate)'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_sevashop_product_cols
  before update on public.sevashop_products
  for each row execute function public.guard_sevashop_product_cols();

alter table public.sevashop_products enable row level security;

-- Public sees active, non-deleted products.
create policy "sevashop_products_public_read" on public.sevashop_products
  for select using (status = 'active' and deleted_at is null);

-- Merchant owner sees their own products in any status.
create policy "sevashop_products_owner_read" on public.sevashop_products
  for select using (
    exists (
      select 1 from public.merchants m
      where m.id = merchant_id and m.owner_profile_id = auth.uid()
    )
  );

create policy "sevashop_products_admin_read" on public.sevashop_products
  for select using (public.is_unit_admin('sevashop') or public.is_steward());

-- Owner of an APPROVED merchant may list products (draft / pending_review).
create policy "sevashop_products_owner_insert" on public.sevashop_products
  for insert to authenticated
  with check (
    auth.uid() is not null
    and created_by = auth.uid()
    and status in ('draft', 'pending_review')
    and authentic_circular = false
    and exists (
      select 1 from public.merchants m
      where m.id = merchant_id
        and m.owner_profile_id = auth.uid()
        and m.status = 'approved'
    )
  );

-- Owner may edit their own products; the guard trigger constrains status/badge.
create policy "sevashop_products_owner_update" on public.sevashop_products
  for update to authenticated
  using (
    deleted_at is null
    and exists (
      select 1 from public.merchants m
      where m.id = merchant_id and m.owner_profile_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.merchants m
      where m.id = merchant_id and m.owner_profile_id = auth.uid()
    )
  );

grant select, insert, update on public.sevashop_products to authenticated;
grant select on public.sevashop_products to anon;

-- ---------------------------------------------------------------------------
-- razorpay_linked_accounts — Route sub-account mapping (schema only this slice;
-- KYC onboarding wired in the payments slice). Service/admin-write only.
-- ---------------------------------------------------------------------------
create table if not exists public.razorpay_linked_accounts (
  id                  uuid      primary key default gen_random_uuid(),
  owner_kind          text      not null
                      check (owner_kind in ('merchant', 'kendra_operator', 'delivery_partner')),
  owner_id            uuid      not null,
  razorpay_account_id text,
  kyc_status          text      not null default 'pending'
                      check (kyc_status in ('pending', 'under_review', 'activated', 'rejected')),
  status              text      not null default 'active'
                      check (status in ('active', 'suspended')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (owner_kind, owner_id)
);

create index if not exists razorpay_linked_accounts_owner_idx
  on public.razorpay_linked_accounts (owner_kind, owner_id);

create trigger set_razorpay_linked_accounts_updated_at
  before update on public.razorpay_linked_accounts
  for each row execute function public.set_updated_at();

alter table public.razorpay_linked_accounts enable row level security;

-- Merchant owner may read their own linked account; admins read all.
create policy "razorpay_linked_accounts_owner_read" on public.razorpay_linked_accounts
  for select using (
    owner_kind = 'merchant'
    and exists (
      select 1 from public.merchants m
      where m.id = owner_id and m.owner_profile_id = auth.uid()
    )
  );

create policy "razorpay_linked_accounts_admin_read" on public.razorpay_linked_accounts
  for select using (public.is_unit_admin('sevashop') or public.is_steward());

-- No client write policy — rows are created by service-role / SECURITY DEFINER only.
grant select on public.razorpay_linked_accounts to authenticated;

-- =============================================================================
-- SECURITY DEFINER transition functions (admin actions)
-- =============================================================================

-- Merchant review: under_review | approved | suspended | rejected.
create or replace function public.sevashop_merchant_review(
  p_merchant_id uuid,
  p_status      text,
  p_reason      text default null
)
returns public.merchants
language plpgsql security definer set search_path = public as $$
declare
  v_caller uuid := auth.uid();
  v_row    public.merchants;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not (public.is_unit_admin('sevashop') or public.is_steward()) then
    raise exception 'not a SevaShop admin' using errcode = '42501';
  end if;
  if p_status not in ('under_review', 'approved', 'suspended', 'rejected') then
    raise exception 'invalid merchant status %', p_status using errcode = '22023';
  end if;

  update public.merchants
     set status          = p_status,
         verified        = (p_status = 'approved'),
         verified_by     = case when p_status = 'approved' then v_caller else verified_by end,
         verified_at     = case when p_status = 'approved' then now() else verified_at end,
         rejected_reason = case when p_status = 'rejected' then p_reason else rejected_reason end
   where id = p_merchant_id and deleted_at is null
   returning * into v_row;

  if not found then
    raise exception 'merchant % not found', p_merchant_id using errcode = 'P0001';
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values ('merchant', p_merchant_id, 'sevashop_merchant_' || p_status, v_caller,
          jsonb_build_object('reason', p_reason));

  return v_row;
end;
$$;

-- Product moderation: active | rejected | archived.
create or replace function public.sevashop_product_moderate(
  p_product_id uuid,
  p_status     text,
  p_reason     text default null
)
returns public.sevashop_products
language plpgsql security definer set search_path = public as $$
declare
  v_caller uuid := auth.uid();
  v_row    public.sevashop_products;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not (public.is_unit_admin('sevashop') or public.is_steward()) then
    raise exception 'not a SevaShop admin' using errcode = '42501';
  end if;
  if p_status not in ('active', 'rejected', 'archived') then
    raise exception 'invalid product status %', p_status using errcode = '22023';
  end if;

  update public.sevashop_products
     set status          = p_status,
         rejected_reason = case when p_status = 'rejected' then p_reason else rejected_reason end
   where id = p_product_id and deleted_at is null
   returning * into v_row;

  if not found then
    raise exception 'product % not found', p_product_id using errcode = 'P0001';
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values ('product', p_product_id, 'sevashop_product_' || p_status, v_caller,
          jsonb_build_object('reason', p_reason));

  return v_row;
end;
$$;

-- Authentic-circular badge grant / revoke (admin only).
create or replace function public.sevashop_product_set_badge(
  p_product_id uuid,
  p_granted    boolean
)
returns public.sevashop_products
language plpgsql security definer set search_path = public as $$
declare
  v_caller uuid := auth.uid();
  v_row    public.sevashop_products;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if not (public.is_unit_admin('sevashop') or public.is_steward()) then
    raise exception 'not a SevaShop admin' using errcode = '42501';
  end if;

  update public.sevashop_products
     set authentic_circular = p_granted,
         badge_granted_by   = case when p_granted then v_caller else null end,
         badge_granted_at   = case when p_granted then now() else null end
   where id = p_product_id and deleted_at is null
   returning * into v_row;

  if not found then
    raise exception 'product % not found', p_product_id using errcode = 'P0001';
  end if;

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values ('product', p_product_id,
          case when p_granted then 'sevashop_badge_granted' else 'sevashop_badge_revoked' end,
          v_caller, '{}'::jsonb);

  return v_row;
end;
$$;

grant execute on function public.sevashop_merchant_review(uuid, text, text)   to authenticated;
grant execute on function public.sevashop_product_moderate(uuid, text, text)  to authenticated;
grant execute on function public.sevashop_product_set_badge(uuid, boolean)    to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
