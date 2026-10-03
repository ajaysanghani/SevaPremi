-- =============================================================================
-- P3.9.4a · SevaShop · Kendra fulfilment — inventory + consignment (DB foundation)
-- Branch: feat/p3.9.4a-inventory-consignment
-- Apply to: Test (workflow_dispatch env=test) THEN Live (gated)
--
-- ADR 011 (Accepted). Additive — new tables only, no existing CHECK widened.
-- Builds the physical-fulfilment layer on the 3a catalogue:
--   kendras, kendra_serviceability, kendra_inventory, kendra_stock_ledger,
--   merchant_consignments, consignment_lines
-- + kendra_goods_receipt() SECURITY DEFINER fn (operator confirms a deposit →
--   stock IN + inventory upsert + ledger; sets consignment status).
--
-- HR1 RLS-first: every table ships RLS + GRANTs here; pgTAP negatives in
-- supabase/tests/kendra_inventory_rls_test.sql.
-- Operator = the Kendra steward (kendras.steward_profile_id, a SevaSaathi Lead).
-- Admin = is_unit_admin('sevashop') OR is_steward(). Stock/inventory are
-- service/function-write only (append-only ledger; inventory upserted by the fn).
--
-- NOTE: wholesale → merchant-settlement-payable-at-receipt is DEFERRED to the
-- settlements slice (P3.9.7) — merchant_settlements does not exist yet. This fn
-- stamps inventory ownership ('kendra' for wholesale, else 'merchant') so the
-- payable can be derived later.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- kendras — local fulfilment hubs (operated by a SevaSaathi Lead)
-- ---------------------------------------------------------------------------
create table if not exists public.kendras (
  id                 uuid    primary key default gen_random_uuid(),
  slug               text    not null unique,
  name               text    not null,
  locality_id        uuid,
  layer              text    check (layer in ('area_cluster', 'district', 'state')),
  steward_profile_id uuid,                  -- the operating SevaSaathi Lead
  host_org_name      text,
  is_virtual         boolean not null default false,
  is_physical        boolean not null default true,
  status             text    not null default 'pending'
                     check (status in ('pending', 'active', 'suspended', 'closed')),
  activated_at       timestamptz,
  created_by         uuid    not null,
  deleted_at         timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists kendras_status_idx  on public.kendras (status, locality_id);
create index if not exists kendras_steward_idx on public.kendras (steward_profile_id);

create trigger set_kendras_updated_at
  before update on public.kendras
  for each row execute function public.set_updated_at();

alter table public.kendras enable row level security;

create policy "kendras_public_read" on public.kendras
  for select using (status = 'active' and deleted_at is null);
create policy "kendras_steward_read" on public.kendras
  for select using (steward_profile_id = auth.uid());
create policy "kendras_admin_read" on public.kendras
  for select using (public.is_unit_admin('sevashop') or public.is_steward());
create policy "kendras_admin_write" on public.kendras
  for all
  using (public.is_unit_admin('sevashop') or public.is_steward())
  with check (public.is_unit_admin('sevashop') or public.is_steward());

grant select on public.kendras to anon, authenticated;
grant insert, update on public.kendras to authenticated;

-- helper predicate (inlined in policies): caller operates this kendra
-- (steward) or is an admin. Expressed directly in each policy below.

-- ---------------------------------------------------------------------------
-- kendra_serviceability — which pincodes a Kendra serves + delivery terms
-- ---------------------------------------------------------------------------
create table if not exists public.kendra_serviceability (
  id                 uuid    primary key default gen_random_uuid(),
  kendra_id          uuid    not null references public.kendras (id) on delete cascade,
  pincode            text,
  locality_id        uuid,
  delivery_fee_paise integer not null default 0 check (delivery_fee_paise >= 0),
  free_above_paise   integer check (free_above_paise is null or free_above_paise >= 0),
  eta_minutes        integer,
  is_active          boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists kendra_serviceability_kendra_idx
  on public.kendra_serviceability (kendra_id);
create index if not exists kendra_serviceability_pincode_idx
  on public.kendra_serviceability (pincode) where is_active;

create trigger set_kendra_serviceability_updated_at
  before update on public.kendra_serviceability
  for each row execute function public.set_updated_at();

alter table public.kendra_serviceability enable row level security;

create policy "kendra_serviceability_public_read" on public.kendra_serviceability
  for select using (is_active = true);
create policy "kendra_serviceability_admin_read" on public.kendra_serviceability
  for select using (public.is_unit_admin('sevashop') or public.is_steward());
create policy "kendra_serviceability_operator_write" on public.kendra_serviceability
  for all
  using (
    public.is_unit_admin('sevashop') or public.is_steward()
    or exists (select 1 from public.kendras k where k.id = kendra_id and k.steward_profile_id = auth.uid())
  )
  with check (
    public.is_unit_admin('sevashop') or public.is_steward()
    or exists (select 1 from public.kendras k where k.id = kendra_id and k.steward_profile_id = auth.uid())
  );

grant select on public.kendra_serviceability to anon, authenticated;
grant insert, update, delete on public.kendra_serviceability to authenticated;

-- ---------------------------------------------------------------------------
-- kendra_inventory — current stock per (kendra, product, merchant).
-- Service/function-write only (upserted by kendra_goods_receipt + future order fns).
-- ---------------------------------------------------------------------------
create table if not exists public.kendra_inventory (
  id            uuid    primary key default gen_random_uuid(),
  kendra_id     uuid    not null references public.kendras (id) on delete cascade,
  product_id    uuid    not null references public.sevashop_products (id) on delete cascade,
  merchant_id   uuid    not null references public.merchants (id) on delete cascade,
  agreement_id  uuid    references public.merchant_agreements (id),
  qty_on_hand   integer not null default 0 check (qty_on_hand >= 0),
  qty_reserved  integer not null default 0 check (qty_reserved >= 0 and qty_reserved <= qty_on_hand),
  ownership     text    not null default 'merchant' check (ownership in ('merchant', 'kendra')),
  reorder_level integer not null default 0,
  updated_at    timestamptz not null default now(),
  unique (kendra_id, product_id, merchant_id)
);

create index if not exists kendra_inventory_kendra_idx on public.kendra_inventory (kendra_id);
create index if not exists kendra_inventory_merchant_idx on public.kendra_inventory (merchant_id);

create trigger set_kendra_inventory_updated_at
  before update on public.kendra_inventory
  for each row execute function public.set_updated_at();

alter table public.kendra_inventory enable row level security;

create policy "kendra_inventory_operator_read" on public.kendra_inventory
  for select using (
    public.is_unit_admin('sevashop') or public.is_steward()
    or exists (select 1 from public.kendras k where k.id = kendra_id and k.steward_profile_id = auth.uid())
    or exists (select 1 from public.merchants m where m.id = merchant_id and m.owner_profile_id = auth.uid())
  );

-- No client write policy — rows are written by SECURITY DEFINER functions only.
grant select on public.kendra_inventory to authenticated;

-- ---------------------------------------------------------------------------
-- kendra_stock_ledger — append-only stock movements (audit + reconstruct)
-- ---------------------------------------------------------------------------
create table if not exists public.kendra_stock_ledger (
  id            uuid    primary key default gen_random_uuid(),
  kendra_id     uuid    not null references public.kendras (id) on delete cascade,
  product_id    uuid    not null,
  merchant_id   uuid    not null,
  delta         integer not null,
  reason        text    not null
                check (reason in ('goods_receipt', 'sale', 'reserve', 'release',
                                  'adjustment', 'damage', 'expiry', 'return_to_merchant', 'rto_restock')),
  ref_type      text,
  ref_id        uuid,
  balance_after integer not null,
  created_by    uuid,
  created_at    timestamptz not null default now()
);

create index if not exists kendra_stock_ledger_kendra_idx
  on public.kendra_stock_ledger (kendra_id, product_id, created_at);

alter table public.kendra_stock_ledger enable row level security;

create policy "kendra_stock_ledger_operator_read" on public.kendra_stock_ledger
  for select using (
    public.is_unit_admin('sevashop') or public.is_steward()
    or exists (select 1 from public.kendras k where k.id = kendra_id and k.steward_profile_id = auth.uid())
  );

-- Append-only, service/function-write only. No update/delete grant ever.
grant select on public.kendra_stock_ledger to authenticated;

-- ---------------------------------------------------------------------------
-- merchant_consignments — a deposit of goods from a merchant to a Kendra
-- ---------------------------------------------------------------------------
create table if not exists public.merchant_consignments (
  id            uuid    primary key default gen_random_uuid(),
  merchant_id   uuid    not null references public.merchants (id) on delete cascade,
  kendra_id     uuid    not null references public.kendras (id) on delete cascade,
  agreement_id  uuid    references public.merchant_agreements (id),
  status        text    not null default 'planned'
                check (status in ('planned', 'in_transit', 'received', 'partial', 'discrepancy', 'closed')),
  planned_at    timestamptz,
  received_at   timestamptz,
  received_by   uuid,
  doc_bucket    text,
  doc_key       text,
  notes         text,
  created_by    uuid    not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists merchant_consignments_merchant_idx
  on public.merchant_consignments (merchant_id, status);
create index if not exists merchant_consignments_kendra_idx
  on public.merchant_consignments (kendra_id, status);

create trigger set_merchant_consignments_updated_at
  before update on public.merchant_consignments
  for each row execute function public.set_updated_at();

-- Guard: only the owning merchant (pre-receipt) or an operator/admin may change
-- status; merchants may only move planned↔in_transit.
create or replace function public.guard_consignment_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_is_admin boolean := public.is_unit_admin('sevashop') or public.is_steward();
  v_is_operator boolean := exists (
    select 1 from public.kendras k where k.id = new.kendra_id and k.steward_profile_id = auth.uid()
  );
begin
  if new.status is distinct from old.status then
    if not (v_is_admin or v_is_operator) then
      -- the merchant owner may only toggle planned↔in_transit
      if not (old.status in ('planned', 'in_transit') and new.status in ('planned', 'in_transit')) then
        raise exception 'consignment receipt is operator-managed (use kendra_goods_receipt)'
          using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_consignment_status
  before update on public.merchant_consignments
  for each row execute function public.guard_consignment_status();

alter table public.merchant_consignments enable row level security;

create policy "merchant_consignments_read" on public.merchant_consignments
  for select using (
    public.is_unit_admin('sevashop') or public.is_steward()
    or exists (select 1 from public.merchants m where m.id = merchant_id and m.owner_profile_id = auth.uid())
    or exists (select 1 from public.kendras k where k.id = kendra_id and k.steward_profile_id = auth.uid())
  );

create policy "merchant_consignments_merchant_insert" on public.merchant_consignments
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and status in ('planned', 'in_transit')
    and exists (
      select 1 from public.merchants m
      where m.id = merchant_id and m.owner_profile_id = auth.uid() and m.status = 'approved'
    )
  );

create policy "merchant_consignments_update" on public.merchant_consignments
  for update to authenticated
  using (
    public.is_unit_admin('sevashop') or public.is_steward()
    or exists (select 1 from public.merchants m where m.id = merchant_id and m.owner_profile_id = auth.uid())
    or exists (select 1 from public.kendras k where k.id = kendra_id and k.steward_profile_id = auth.uid())
  )
  with check (
    public.is_unit_admin('sevashop') or public.is_steward()
    or exists (select 1 from public.merchants m where m.id = merchant_id and m.owner_profile_id = auth.uid())
    or exists (select 1 from public.kendras k where k.id = kendra_id and k.steward_profile_id = auth.uid())
  );

grant select, insert, update on public.merchant_consignments to authenticated;

-- ---------------------------------------------------------------------------
-- consignment_lines — line items of a deposit
-- ---------------------------------------------------------------------------
create table if not exists public.consignment_lines (
  id              uuid    primary key default gen_random_uuid(),
  consignment_id  uuid    not null references public.merchant_consignments (id) on delete cascade,
  product_id      uuid    not null references public.sevashop_products (id),
  qty_planned     integer not null check (qty_planned >= 0),
  qty_received    integer not null default 0 check (qty_received >= 0),
  unit_cost_paise integer check (unit_cost_paise is null or unit_cost_paise >= 0),
  batch           text,
  expiry          date,
  created_at      timestamptz not null default now()
);

create index if not exists consignment_lines_consignment_idx
  on public.consignment_lines (consignment_id);

alter table public.consignment_lines enable row level security;

create policy "consignment_lines_read" on public.consignment_lines
  for select using (
    exists (
      select 1 from public.merchant_consignments c
      where c.id = consignment_id
        and (
          public.is_unit_admin('sevashop') or public.is_steward()
          or exists (select 1 from public.merchants m where m.id = c.merchant_id and m.owner_profile_id = auth.uid())
          or exists (select 1 from public.kendras k where k.id = c.kendra_id and k.steward_profile_id = auth.uid())
        )
    )
  );

-- Merchant manages line items on their own consignment before it is received.
create policy "consignment_lines_merchant_write" on public.consignment_lines
  for all to authenticated
  using (
    exists (
      select 1 from public.merchant_consignments c
      join public.merchants m on m.id = c.merchant_id
      where c.id = consignment_id and m.owner_profile_id = auth.uid()
        and c.status in ('planned', 'in_transit')
    )
  )
  with check (
    exists (
      select 1 from public.merchant_consignments c
      join public.merchants m on m.id = c.merchant_id
      where c.id = consignment_id and m.owner_profile_id = auth.uid()
        and c.status in ('planned', 'in_transit')
    )
  );

grant select, insert, update, delete on public.consignment_lines to authenticated;

-- =============================================================================
-- kendra_goods_receipt — operator confirms received quantities for a deposit.
-- p_lines: jsonb array of { "line_id": uuid, "qty_received": int }.
-- =============================================================================
create or replace function public.kendra_goods_receipt(
  p_consignment_id uuid,
  p_lines          jsonb
)
returns public.merchant_consignments
language plpgsql security definer set search_path = public as $$
declare
  v_caller   uuid := auth.uid();
  v_con      public.merchant_consignments;
  v_ownership text;
  v_line     record;
  v_recv     integer;
  v_planned_total  integer := 0;
  v_received_total integer := 0;
  v_balance  integer;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select * into v_con from public.merchant_consignments where id = p_consignment_id;
  if not found then
    raise exception 'consignment % not found', p_consignment_id using errcode = 'P0001';
  end if;

  if not (public.is_unit_admin('sevashop') or public.is_steward()
          or exists (select 1 from public.kendras k
                     where k.id = v_con.kendra_id and k.steward_profile_id = v_caller)) then
    raise exception 'not the Kendra operator' using errcode = '42501';
  end if;

  if v_con.status not in ('planned', 'in_transit') then
    raise exception 'consignment % already processed', p_consignment_id using errcode = 'P0001';
  end if;

  select case when ma.terms_kind = 'wholesale' then 'kendra' else 'merchant' end
    into v_ownership
    from public.merchant_agreements ma where ma.id = v_con.agreement_id;
  v_ownership := coalesce(v_ownership, 'merchant');

  for v_line in select * from public.consignment_lines where consignment_id = p_consignment_id loop
    v_planned_total := v_planned_total + v_line.qty_planned;

    select (elem->>'qty_received')::integer into v_recv
      from jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) elem
      where (elem->>'line_id')::uuid = v_line.id
      limit 1;
    v_recv := coalesce(v_recv, 0);
    if v_recv < 0 then
      raise exception 'qty_received must be >= 0' using errcode = '22023';
    end if;

    update public.consignment_lines set qty_received = v_recv where id = v_line.id;
    v_received_total := v_received_total + v_recv;

    if v_recv > 0 then
      insert into public.kendra_inventory
        (kendra_id, product_id, merchant_id, agreement_id, qty_on_hand, ownership)
      values
        (v_con.kendra_id, v_line.product_id, v_con.merchant_id, v_con.agreement_id, v_recv, v_ownership)
      on conflict (kendra_id, product_id, merchant_id) do update
        set qty_on_hand  = kendra_inventory.qty_on_hand + excluded.qty_on_hand,
            agreement_id = coalesce(excluded.agreement_id, kendra_inventory.agreement_id),
            updated_at   = now();

      select qty_on_hand into v_balance from public.kendra_inventory
        where kendra_id = v_con.kendra_id and product_id = v_line.product_id
          and merchant_id = v_con.merchant_id;

      insert into public.kendra_stock_ledger
        (kendra_id, product_id, merchant_id, delta, reason, ref_type, ref_id, balance_after, created_by)
      values
        (v_con.kendra_id, v_line.product_id, v_con.merchant_id, v_recv, 'goods_receipt',
         'consignment', p_consignment_id, v_balance, v_caller);
    end if;
  end loop;

  update public.merchant_consignments
     set status = case
                    when v_received_total = 0 then 'discrepancy'
                    when v_received_total < v_planned_total then 'partial'
                    else 'received'
                  end,
         received_at = now(),
         received_by = v_caller
   where id = p_consignment_id
   returning * into v_con;

  -- P3.9.7: wholesale → create a merchant_settlements payable here (table TBD).

  insert into public.audit_log (entity_type, entity_id, event, actor_id, payload_jsonb)
  values ('consignment', p_consignment_id, 'kendra_goods_receipt', v_caller,
          jsonb_build_object('received_total', v_received_total, 'planned_total', v_planned_total,
                             'ownership', v_ownership));

  return v_con;
end;
$$;

grant execute on function public.kendra_goods_receipt(uuid, jsonb) to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
