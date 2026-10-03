-- =============================================================================
-- P3.12 Slice 7 — Blueprint promo codes + discount wired into checkout
-- ADR 014 Decision D (promo: designer rupee share only, designer opt-in required).
-- Additive new table + 2 new snapshot columns on blueprint_orders → ADR 014
-- freeze waiver.
--
-- NEW: blueprint_promo_codes
--   code                    — TEXT UNIQUE, normalised uppercase [A-Z0-9_-] 3-30 chars.
--   discount_kind           — 'flat' (paise off the designer share)
--                           | 'pct'  (integer % of the designer rupee share; 1-100)
--   discount_value          — paise amount OR integer percent
--   blueprint_content_id?   — NULL = campaign applies to all opted-in blueprints
--   designer_optin_required — always true in v1; the listing's promo_opt_in must be true
--   valid_from / valid_to   — validity window; valid_to > valid_from enforced by CHECK
--   max_uses / uses_count   — NULL max_uses = unlimited; uses_count incremented atomically
--
-- MODIFIED: blueprint_orders (additive)
--   + list_price_paise  — full listing price BEFORE discount (snapshot at order time)
--   + discount_paise    — rupee discount applied (0 for no-promo orders)
--   amount_paise (existing) is now BUYER'S PAYMENT = list_price_paise - discount_paise
--   Existing rows backfilled: list_price_paise = amount_paise, discount_paise = 0.
--
--   The existing amount_split constraint (ngo + platform + designer = amount_paise)
--   still holds because designer absorbs the full discount:
--     designer_amt_final = list_price - ngo - platform - discount
--     sum = ngo + platform + designer_amt_final
--         = list_price - discount = amount_paise  ✓
--
-- CHANGED: blueprint_place_order
--   Old 3-arg signature (uuid, uuid, integer) is dropped.
--   New 4-arg signature (uuid, uuid, integer, text DEFAULT NULL) replaces it.
--   All existing callers that omit promo_code continue to work: PostgreSQL resolves
--   the 3-positional call to the new 4-arg function with p_promo_code = NULL.
--
-- Discount algorithm (mirrors computePromoDiscount in blueprint-promo.ts):
--   base_designer = list_price - ngo_amt - platform_amt
--   raw_discount  = flat: discount_value (paise)
--                   pct:  round(base_designer * discount_value / 100)
--   discount      = least(raw_discount, base_designer)   -- capped ≥ 0
--   designer_amt  = base_designer - discount
--   buyer_pays    = list_price - discount   (ngo + platform are UNCHANGED)
--
-- Double-spend guard on max_uses: FOR UPDATE on the promo row serialises
-- concurrent buyers so two cannot race past the `uses_count < max_uses` check.
--
-- Hard rules: HR1 RLS-first, HR3 no client/agent writes to promo_codes
-- (authenticated SELECT only; admin uses service_role or future RPC), HR6
-- non-custody (Razorpay Route; NGO + platform unaffected by promo).
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. blueprint_promo_codes
-- ---------------------------------------------------------------------------
create table if not exists public.blueprint_promo_codes (
  id                      uuid        primary key default gen_random_uuid(),
  -- Codes are stored uppercase; the RPC normalises the input with upper().
  code                    text        not null unique
                            check (code ~ '^[A-Z0-9_-]{3,30}$'),
  discount_kind           text        not null
                            check (discount_kind in ('flat', 'pct')),
  -- flat → paise amount off the designer share (e.g. 5000 = ₹50)
  -- pct  → integer percent of the designer's base rupee share (1-100)
  discount_value          integer     not null
                            check (discount_value > 0),
  -- NULL = applies to all opted-in blueprints; non-null = scoped to one blueprint
  blueprint_content_id    uuid        references public.content (id) on delete set null,
  -- When true the listing's promo_opt_in must be true before applying the code.
  designer_optin_required boolean     not null default true,
  valid_from              timestamptz not null default now(),
  valid_to                timestamptz not null,
  -- NULL = unlimited uses
  max_uses                integer
                            check (max_uses is null or max_uses > 0),
  -- Incremented atomically in blueprint_place_order; never decremented.
  uses_count              integer     not null default 0
                            check (uses_count >= 0),
  created_by              uuid        references public.profiles (id) on delete set null,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  constraint blueprint_promo_codes_valid_window
    check (valid_to > valid_from),
  -- Ensure pct discount_value is a sensible percentage (1-100)
  constraint blueprint_promo_codes_pct_cap
    check (discount_kind <> 'pct' or discount_value between 1 and 100)
);

-- Fast lookup by code text (normalised to upper-case in the RPC).
create index if not exists blueprint_promo_codes_code_idx
  on public.blueprint_promo_codes (upper(code));

-- For scoped campaigns: find all active promos for a given blueprint.
create index if not exists blueprint_promo_codes_content_idx
  on public.blueprint_promo_codes (blueprint_content_id)
  where blueprint_content_id is not null;

create trigger set_blueprint_promo_codes_updated_at
  before update on public.blueprint_promo_codes
  for each row execute function public.set_updated_at();

alter table public.blueprint_promo_codes enable row level security;

-- SELECT: authenticated users may look up a code by value (the code text is the
-- credential; listing it does not grant discount — discount is applied only
-- when placed via blueprint_place_order). No client write — promo codes are
-- managed via service_role (future admin UI adds them).
create policy "blueprint_promo_codes_select" on public.blueprint_promo_codes
  for select using (auth.uid() is not null);

grant select on public.blueprint_promo_codes to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Add snapshot columns to blueprint_orders.
--    Add WITHOUT the list_price check first; backfill; then add the check
--    (avoids a constraint violation from the temporary default = 0).
-- ---------------------------------------------------------------------------
alter table public.blueprint_orders
  add column if not exists list_price_paise integer not null default 0,
  add column if not exists discount_paise   integer not null default 0
    check (discount_paise >= 0);

-- Backfill: existing orders had no promo applied, so list price = amount paid.
update public.blueprint_orders
   set list_price_paise = amount_paise
 where list_price_paise = 0;

-- Now all rows have list_price_paise > 0; add the check.
alter table public.blueprint_orders
  add constraint blueprint_orders_list_price_positive
    check (list_price_paise > 0);

-- ---------------------------------------------------------------------------
-- 3. Drop old 3-arg blueprint_place_order and replace with a 4-arg version
--    that accepts an optional promo code (DEFAULT NULL → no behaviour change
--    for callers that omit it).
-- ---------------------------------------------------------------------------
drop function if exists public.blueprint_place_order(uuid, uuid, integer);

create or replace function public.blueprint_place_order(
  p_blueprint_content_id uuid,
  p_ngo_stakeholder_id   uuid,
  p_amount_paise         integer,     -- full listing price (or PWYW amount) before discount
  p_promo_code           text default null
)
returns public.blueprint_orders
language plpgsql security definer set search_path = public as $$
declare
  v_buyer         uuid    := auth.uid();
  v_listing       public.blueprint_listings;
  v_author        uuid;
  v_designer_acct text;
  v_ngo_acct      text;
  v_ngo_amt       integer;
  v_platform_amt  integer;
  v_base_designer integer;  -- designer share from the uncapped split (before discount)
  v_discount      integer := 0;
  v_designer_amt  integer;
  v_buyer_pays    integer;
  v_promo         public.blueprint_promo_codes;
  v_order         public.blueprint_orders;
  v_order_no      text;
begin
  if v_buyer is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select * into v_listing from public.blueprint_listings
   where blueprint_content_id = p_blueprint_content_id;
  if not found or v_listing.status <> 'active' then
    raise exception 'blueprint is not for sale' using errcode = 'P0001';
  end if;
  if v_listing.pricing_mode = 'free' then
    raise exception 'free blueprints do not require checkout' using errcode = '22023';
  end if;

  -- p_amount_paise is the FULL listing price (validated against the listing rule).
  -- The promo discount is applied AFTER this check, not to the amount the buyer
  -- passes in.
  if v_listing.pricing_mode = 'fixed' then
    if p_amount_paise is distinct from v_listing.price_paise then
      raise exception 'amount must equal the fixed price' using errcode = '22023';
    end if;
  elsif v_listing.pricing_mode = 'pwyw' then
    if p_amount_paise < v_listing.min_pwyw_paise then
      raise exception 'amount is below the minimum' using errcode = '22023';
    end if;
  end if;

  select author_id into v_author from public.content where id = p_blueprint_content_id;
  if v_author is null then
    raise exception 'blueprint not found' using errcode = 'P0001';
  end if;
  if v_author = v_buyer then
    raise exception 'you cannot buy your own blueprint' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.blueprint_entitlements
    where buyer_id = v_buyer and blueprint_content_id = p_blueprint_content_id
  ) then
    raise exception 'you already own this blueprint' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.blueprint_ngo_options
    where blueprint_content_id = p_blueprint_content_id
      and stakeholder_id = p_ngo_stakeholder_id
  ) then
    raise exception 'chosen NGO is not eligible for this blueprint' using errcode = '22023';
  end if;

  perform public.blueprint_assert_payee_payable('designer', v_author);
  perform public.blueprint_assert_payee_payable('ngo', p_ngo_stakeholder_id);

  select razorpay_account_id into v_designer_acct from public.razorpay_linked_accounts
   where owner_kind = 'designer' and owner_id = v_author;
  select razorpay_account_id into v_ngo_acct from public.razorpay_linked_accounts
   where owner_kind = 'ngo' and owner_id = p_ngo_stakeholder_id;

  -- Deterministic coupled split (ADR 014 Decision D).
  -- NGO + platform are always computed from the FULL listing price (p_amount_paise).
  -- They are NEVER touched by a promo. The designer absorbs the rounding remainder
  -- AND the full promo discount.
  v_ngo_amt      := round(p_amount_paise * v_listing.ngo_pct      / 100.0)::integer;
  v_platform_amt := round(p_amount_paise * v_listing.platform_pct / 100.0)::integer;
  v_base_designer := p_amount_paise - v_ngo_amt - v_platform_amt;

  -- ---------------------------------------------------------------------------
  -- Promo code — optional. All server-side validation here; atomic uses_count
  -- increment prevents double-spend.
  -- ---------------------------------------------------------------------------
  if p_promo_code is not null then
    -- FOR UPDATE serialises concurrent buyers trying the same code in the same
    -- transaction window so they cannot both pass the max_uses check.
    select * into v_promo from public.blueprint_promo_codes
     where upper(code) = upper(p_promo_code)
     for update;
    if not found then
      raise exception 'promo code not found' using errcode = '22023';
    end if;

    if now() < v_promo.valid_from or now() > v_promo.valid_to then
      raise exception 'promo code is not active' using errcode = '22023';
    end if;

    -- Scoped promo: must match this blueprint or be global (NULL).
    if v_promo.blueprint_content_id is not null
       and v_promo.blueprint_content_id <> p_blueprint_content_id then
      raise exception 'promo code is not valid for this blueprint' using errcode = '22023';
    end if;

    -- Designer opt-in: the listing must have promo_opt_in = true.
    if v_promo.designer_optin_required and not v_listing.promo_opt_in then
      raise exception 'designer has not enabled promo discounts for this blueprint'
        using errcode = 'P0001';
    end if;

    -- Compute raw discount before the ≥0 cap.
    if v_promo.discount_kind = 'flat' then
      v_discount := v_promo.discount_value;
    elsif v_promo.discount_kind = 'pct' then
      -- Percent of the designer's base rupee share (not the total price).
      v_discount := round(v_base_designer * v_promo.discount_value / 100.0)::integer;
    end if;

    -- Cap: the designer share can reach 0 but NEVER go negative.
    v_discount := least(v_discount, v_base_designer);

    -- Atomic max-uses increment; raises if the code is now exhausted.
    update public.blueprint_promo_codes
       set uses_count = uses_count + 1
     where id = v_promo.id
       and (max_uses is null or uses_count < max_uses);
    if not found then
      raise exception 'promo code has reached its maximum uses' using errcode = 'P0001';
    end if;
  end if;

  -- Final amounts after promo.
  v_designer_amt := v_base_designer - v_discount;
  v_buyer_pays   := p_amount_paise - v_discount;

  v_order_no := 'BP' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  -- Persist snapshot: amount_paise = buyer_pays; list_price_paise = full price.
  -- ngo + platform + designer = buyer_pays = amount_paise (constraint still holds).
  insert into public.blueprint_orders (
    order_no, buyer_id, blueprint_content_id, ngo_stakeholder_id, designer_id,
    pricing_mode,
    amount_paise, list_price_paise, discount_paise,
    ngo_pct, platform_pct, designer_pct,
    ngo_amount_paise, platform_amount_paise, designer_amount_paise,
    promo_code, status
  ) values (
    v_order_no, v_buyer, p_blueprint_content_id, p_ngo_stakeholder_id, v_author,
    v_listing.pricing_mode,
    v_buyer_pays, p_amount_paise, v_discount,
    v_listing.ngo_pct, v_listing.platform_pct, v_listing.designer_pct,
    v_ngo_amt, v_platform_amt, v_designer_amt,
    case when p_promo_code is not null then upper(p_promo_code) else null end,
    'created'
  )
  returning * into v_order;

  insert into public.blueprint_payment_splits
    (order_id, payee_kind, stakeholder_id, payee_account_ref, amount_paise)
  values
    (v_order.id, 'designer', null,                 v_designer_acct, v_designer_amt),
    (v_order.id, 'ngo',      p_ngo_stakeholder_id, v_ngo_acct,      v_ngo_amt),
    (v_order.id, 'platform', null,                 null,            v_platform_amt);

  -- Audit: best-effort so a missing partition never rolls back a settled order.
  begin
    insert into public.audit_log (entity_type, entity_id, action, actor_id, actor_kind, metadata)
    values (
      'blueprint_order', v_order.id, 'other', v_buyer, 'user',
      jsonb_build_object(
        'event',            'blueprint_order_placed',
        'amount_paise',     v_buyer_pays,
        'list_price_paise', p_amount_paise,
        'discount_paise',   v_discount,
        'promo_code',       case when p_promo_code is not null then upper(p_promo_code) else null end,
        'ngo_stakeholder_id', p_ngo_stakeholder_id
      )::text
    );
  exception when others then
    null;
  end;

  return v_order;
end;
$$;

grant execute on function public.blueprint_place_order(uuid, uuid, integer, text) to authenticated;

commit;

-- =============================================================================
-- END OF MIGRATION
-- =============================================================================
