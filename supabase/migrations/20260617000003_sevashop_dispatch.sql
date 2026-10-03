-- =============================================================================
-- P3.9 · SevaShop drop-ship dispatch (ADR 012 — merchant/ops fulfilment)
--
-- Drop-ship has no Kendra operator, so the existing `packed` step (operator-gated,
-- inventory-converting) does not apply. This adds the drop-ship advance path:
--   confirmed --dispatch(+tracking)--> dispatched --deliver--> delivered
-- gated to the SELLING MERCHANT or SevaShop ops/admin (founder decision 17 Jun
-- 2026 — merchant self-serves by default, ops is the fallback).
--
-- Adds: sevashop_orders.tracking_ref; a fulfilment-projection read FUNCTION for
-- merchants (NOT a base-table policy — a whole-row policy would also expose the
-- order's financial aggregates / other merchants' payables in a multi-merchant
-- order); and two SECURITY DEFINER transition functions.
-- =============================================================================

alter table public.sevashop_orders add column if not exists tracking_ref text;

-- A drop-ship merchant fulfils their OWN line items and needs the buyer's ship-to
-- (PII, HR10: fulfilment basis, like the Kendra operator) — but NOT the order's
-- financial aggregates (the order total may span OTHER merchants). So merchants get
-- NO base-table read policy; they read a fulfilment projection via this function,
-- which returns only fulfilment columns + their own items, scoped to the caller.
create or replace function public.sevashop_merchant_orders()
returns table (
  id               uuid,
  order_no         text,
  status           text,
  contact_name     text,
  contact_phone    text,
  shipping_address text,
  tracking_ref     text,
  created_at       timestamptz,
  items            jsonb
)
language sql security definer set search_path = public stable as $$
  select o.id, o.order_no, o.status, o.contact_name, o.contact_phone,
         o.shipping_address, o.tracking_ref, o.created_at,
         coalesce((
           select jsonb_agg(jsonb_build_object('title', oi.title_snapshot, 'qty', oi.qty)
                            order by oi.title_snapshot)
             from public.sevashop_order_items oi
             join public.merchants m on m.id = oi.merchant_id
            where oi.order_id = o.id and m.owner_profile_id = auth.uid()
         ), '[]'::jsonb) as items
    from public.sevashop_orders o
   where exists (
     select 1 from public.sevashop_order_items oi
       join public.merchants m on m.id = oi.merchant_id
      where oi.order_id = o.id and m.owner_profile_id = auth.uid()
   )
   order by o.created_at desc
   limit 100;
$$;

grant execute on function public.sevashop_merchant_orders() to authenticated;

-- ---------------------------------------------------------------------------
-- sevashop_order_dispatch — confirmed → dispatched, captures a 3PL/courier
-- tracking ref. Gated: selling merchant OR sevashop admin/steward.
-- ---------------------------------------------------------------------------
create or replace function public.sevashop_order_dispatch(p_order_id uuid, p_tracking_ref text)
returns public.sevashop_orders
language plpgsql security definer set search_path = public as $$
declare
  v_caller    uuid := auth.uid();
  v_order     public.sevashop_orders;
  v_is_admin  boolean;
  v_is_seller boolean;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select * into v_order from public.sevashop_orders where id = p_order_id for update;
  if not found then
    raise exception 'order % not found', p_order_id using errcode = 'P0001';
  end if;

  v_is_admin := public.is_unit_admin('sevashop') or public.is_steward();
  v_is_seller := exists (
    select 1 from public.sevashop_order_items oi
      join public.merchants m on m.id = oi.merchant_id
     where oi.order_id = p_order_id and m.owner_profile_id = v_caller
  );
  if not (v_is_admin or v_is_seller) then
    raise exception 'only the selling merchant or ops can dispatch this order'
      using errcode = '42501';
  end if;

  if v_order.status <> 'confirmed' then
    raise exception 'only confirmed orders can be dispatched (was %)', v_order.status
      using errcode = 'P0001';
  end if;

  update public.sevashop_orders
     set status = 'dispatched', tracking_ref = nullif(trim(p_tracking_ref), '')
   where id = p_order_id
   returning * into v_order;

  perform public.sevashop_audit('sevashop_order', v_order.id, 'sevashop_order_dispatched', v_caller,
            jsonb_build_object('tracking_ref', v_order.tracking_ref));
  return v_order;
end;
$$;

grant execute on function public.sevashop_order_dispatch(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- sevashop_order_deliver — dispatched → delivered. Same gate (seller or ops).
-- ---------------------------------------------------------------------------
create or replace function public.sevashop_order_deliver(p_order_id uuid)
returns public.sevashop_orders
language plpgsql security definer set search_path = public as $$
declare
  v_caller    uuid := auth.uid();
  v_order     public.sevashop_orders;
  v_is_admin  boolean;
  v_is_seller boolean;
begin
  if v_caller is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select * into v_order from public.sevashop_orders where id = p_order_id for update;
  if not found then
    raise exception 'order % not found', p_order_id using errcode = 'P0001';
  end if;

  v_is_admin := public.is_unit_admin('sevashop') or public.is_steward();
  v_is_seller := exists (
    select 1 from public.sevashop_order_items oi
      join public.merchants m on m.id = oi.merchant_id
     where oi.order_id = p_order_id and m.owner_profile_id = v_caller
  );
  if not (v_is_admin or v_is_seller) then
    raise exception 'only the selling merchant or ops can mark this order delivered'
      using errcode = '42501';
  end if;

  if v_order.status <> 'dispatched' then
    raise exception 'only dispatched orders can be delivered (was %)', v_order.status
      using errcode = 'P0001';
  end if;

  update public.sevashop_orders
     set status = 'delivered'
   where id = p_order_id
   returning * into v_order;

  perform public.sevashop_audit('sevashop_order', v_order.id, 'sevashop_order_delivered', v_caller,
            '{}'::jsonb);
  return v_order;
end;
$$;

grant execute on function public.sevashop_order_deliver(uuid) to authenticated;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
