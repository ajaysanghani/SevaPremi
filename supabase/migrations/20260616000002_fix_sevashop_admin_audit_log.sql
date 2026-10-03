-- =============================================================================
-- P3.9.3/P3.9.4 hotfix · SevaShop ADMIN functions wrote to audit_log with the
-- OLD P2 columns (entity_type, entity_id, event, actor_id, payload_jsonb). The
-- v2 audit_log (20260523000018_v2_c21_ai_audit.sql) is partitioned with a
-- different shape: (entity_type, entity_id, action[CHECK], actor_id,
-- actor_kind[CHECK], before, after, metadata, created_at). So each of these
-- SECURITY DEFINER functions fails with
--   "column \"event\" of relation \"audit_log\" does not exist"
-- the first time it runs.
--
-- The checkout-path functions were already fixed in
-- 20260615000002_fix_sevashop_audit_log.sql, which introduced the reusable
-- helper public.sevashop_audit(p_entity_type, p_entity_id, p_event, p_actor,
-- p_payload) that writes the correct v2 columns (action='other', event+payload
-- folded into metadata text). This migration applies the same fix to the four
-- ADMIN-path functions that carry the same latent bug:
--   - sevashop_merchant_review   (20260614000001_v2_c18_sevashop_catalogue.sql)
--   - sevashop_product_moderate  (same file)
--   - sevashop_product_set_badge (same file)
--   - kendra_goods_receipt       (20260614000003_v2_kendra_inventory_consignment.sql)
--
-- Bodies are copied verbatim from their source migrations; ONLY the audit
-- insert is changed to `perform public.sevashop_audit(...)`. Reached via
-- /admin/sevashop (merchant vetting, product moderation, badge) and the Kendra
-- goods-receipt console (/sevashop/kendra). Without this, admin merchant
-- approval, product publish, badge grant, and goods-receipt all fail.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- sevashop_merchant_review (corrected audit write)
-- ---------------------------------------------------------------------------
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

  perform public.sevashop_audit('merchant', p_merchant_id, 'sevashop_merchant_' || p_status, v_caller,
            jsonb_build_object('reason', p_reason));

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- sevashop_product_moderate (corrected audit write)
-- ---------------------------------------------------------------------------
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

  perform public.sevashop_audit('product', p_product_id, 'sevashop_product_' || p_status, v_caller,
            jsonb_build_object('reason', p_reason));

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- sevashop_product_set_badge (corrected audit write)
-- ---------------------------------------------------------------------------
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

  perform public.sevashop_audit('product', p_product_id,
            case when p_granted then 'sevashop_badge_granted' else 'sevashop_badge_revoked' end,
            v_caller, '{}'::jsonb);

  return v_row;
end;
$$;

grant execute on function public.sevashop_merchant_review(uuid, text, text)   to authenticated;
grant execute on function public.sevashop_product_moderate(uuid, text, text)  to authenticated;
grant execute on function public.sevashop_product_set_badge(uuid, boolean)    to authenticated;

-- ---------------------------------------------------------------------------
-- kendra_goods_receipt (corrected audit write)
-- ---------------------------------------------------------------------------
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

  perform public.sevashop_audit('consignment', p_consignment_id, 'kendra_goods_receipt', v_caller,
            jsonb_build_object('received_total', v_received_total, 'planned_total', v_planned_total,
                               'ownership', v_ownership));

  return v_con;
end;
$$;

grant execute on function public.kendra_goods_receipt(uuid, jsonb) to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
