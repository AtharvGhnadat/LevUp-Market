-- Checkout reuses the existing orders, order items, payment events and file authorization.
create table private.commerce_settings (
  id boolean primary key default true check (id),
  tax_mode text not null check (tax_mode in ('included', 'added', 'not_charged')),
  tax_bps integer not null check (tax_bps between 0 and 10000),
  shipping_paise integer check (shipping_paise >= 0),
  shipping_pin_prefixes text[] not null default '{}',
  seller_name text not null check (length(btrim(seller_name)) between 1 and 120),
  seller_address text check (length(seller_address) <= 500),
  seller_tax_id text check (length(seller_tax_id) <= 40),
  support_email text check (length(support_email) <= 160),
  check ((tax_mode = 'not_charged') = (tax_bps = 0))
);
revoke all on private.commerce_settings from public, anon, authenticated;
grant usage on schema private to service_role;
grant select on private.commerce_settings to service_role;

alter table public.orders
  add column checkout_fingerprint text,
  add column checkout_contact jsonb,
  add column billing_address jsonb,
  add column pricing_snapshot jsonb,
  add column paid_at timestamptz,
  add column shipping_paise integer not null default 0 check (shipping_paise >= 0);

create index orders_checkout_pending on public.orders (user_id, checkout_fingerprint)
  where checkout_fingerprint is not null and status = 'pending_payment';
create index orders_checkout_recent on public.orders (user_id, created_at desc)
  where checkout_fingerprint is not null;

alter table public.order_items
  add column checkout_line jsonb;

-- A new provider reference per expired payment session. Reopening an active session uses
-- the same reference. The pending order itself is durable across sessions and restarts.
create table public.checkout_attempts (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(id) on delete restrict,
  provider_order_id text not null unique default ('lp_' || replace(gen_random_uuid()::text, '-', '')),
  provider_mode text not null check (provider_mode in ('sandbox', 'production')),
  status text not null default 'created' check (status in
    ('created', 'processing', 'pending', 'paid', 'failed', 'cancelled', 'expired')),
  provider_payment_id text,
  session_id text,
  expires_at timestamptz not null default (now() + interval '1 hour'),
  created_at timestamptz not null default now(),
  last_checked_at timestamptz
);
create index checkout_attempts_order on public.checkout_attempts (order_id, created_at desc);
create unique index checkout_attempts_current on public.checkout_attempts (order_id)
  where status <> 'expired';
create unique index checkout_attempts_paid_payment on public.checkout_attempts (provider_payment_id)
  where status = 'paid';

create table public.order_fulfillments (
  order_id text primary key references public.orders(id) on delete restrict,
  status text not null default 'awaiting_dispatch' check (status in
    ('awaiting_dispatch', 'dispatched', 'delivered', 'cancelled')),
  address_snapshot jsonb not null,
  tracking_reference text check (length(tracking_reference) <= 160),
  dispatched_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.order_documents (
  order_id text primary key references public.orders(id) on delete restrict,
  number bigint generated always as identity unique,
  issued_at timestamptz not null default now(),
  snapshot jsonb not null
);

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
  values ('commerce-receipts','commerce-receipts',false,5242880,array['application/pdf'])
  on conflict (id) do update set public=false, file_size_limit=5242880,
    allowed_mime_types=excluded.allowed_mime_types;

create table public.commerce_order_history (
  id bigint generated always as identity primary key,
  order_id text not null references public.orders(id) on delete restrict,
  status public.order_status_enum not null,
  changed_at timestamptz not null default now()
);
create index commerce_order_history_order on public.commerce_order_history (order_id,changed_at);
alter table public.commerce_order_history enable row level security;
revoke all on public.commerce_order_history from public,anon,authenticated;
grant select,insert on public.commerce_order_history to service_role;
grant usage on sequence public.commerce_order_history_id_seq to service_role;
create function private.commerce_log_order_state() returns trigger language plpgsql
  security invoker set search_path='' as $$
begin
  if new.checkout_fingerprint is not null then
    if tg_op='INSERT' or old.status is distinct from new.status then
      insert into public.commerce_order_history (order_id,status) values(new.id,new.status);
    end if;
  end if;
  return new;
end $$;
revoke all on function private.commerce_log_order_state() from public,anon,authenticated;
create trigger commerce_log_order_state after insert or update of status on public.orders
  for each row execute function private.commerce_log_order_state();

alter table public.checkout_attempts enable row level security;
alter table public.order_fulfillments enable row level security;
alter table public.order_documents enable row level security;
revoke all on public.checkout_attempts, public.order_fulfillments, public.order_documents
  from public, anon, authenticated;
grant select, insert, update on public.checkout_attempts, public.order_fulfillments to service_role;
revoke update, delete on public.order_documents from service_role;
grant select, insert on public.order_documents to service_role;
grant usage, select on sequence public.order_documents_number_seq to service_role;
grant select on public.order_fulfillments to authenticated;
grant select (order_id, number, issued_at) on public.order_documents to authenticated;
create policy own_order_fulfillment on public.order_fulfillments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
create policy own_order_document on public.order_documents for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));

revoke insert, update, delete on public.orders, public.order_items, public.payment_events,
  public.deliverable_entitlements from public, anon, authenticated;
grant select, insert, update on public.orders, public.deliverable_entitlements to service_role;
grant select, insert on public.order_items, public.payment_events to service_role;
grant select on public.projects, public.project_packages, public.delivery_methods,
  public.project_deliverable_files, private.project_deliverable_objects to service_role;
grant execute on function public.validate_project_selection(jsonb) to service_role;

alter table public.deliverable_entitlements
  add column catalog_file_id uuid references public.project_deliverable_files(id) on delete set null;
create index deliverable_entitlements_catalog_file on public.deliverable_entitlements (catalog_file_id);
create unique index deliverable_entitlements_order_catalog_file
  on public.deliverable_entitlements (order_id, catalog_file_id) where catalog_file_id is not null;
grant select (catalog_file_id) on public.deliverable_entitlements to authenticated;

create function private.commerce_lock_order_snapshot() returns trigger language plpgsql
  security invoker set search_path='' as $$
begin
  if old.checkout_fingerprint is not null and
    row(new.user_id,new.checkout_fingerprint,new.checkout_contact,new.shipping_address,new.billing_address,
      new.subtotal_paise,new.tax_paise,new.shipping_paise,new.total_paise,new.currency,new.pricing_snapshot)
    is distinct from
    row(old.user_id,old.checkout_fingerprint,old.checkout_contact,old.shipping_address,old.billing_address,
      old.subtotal_paise,old.tax_paise,old.shipping_paise,old.total_paise,old.currency,old.pricing_snapshot)
  then
    raise exception 'Checkout snapshots are immutable.' using errcode='PT409';
  end if;
  return new;
end $$;
revoke all on function private.commerce_lock_order_snapshot() from public,anon,authenticated;
create trigger commerce_lock_order_snapshot before update on public.orders
  for each row execute function private.commerce_lock_order_snapshot();

create function public.commerce_quote(p_items jsonb, p_pin text default null)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  cfg private.commerce_settings%rowtype;
  selections jsonb;
  item jsonb;
  hardware boolean;
  shipping integer;
  serviceable boolean;
  unit_tax integer;
  shipping_tax integer;
  tax integer := 0;
  edition integer := 0;
  kits integer := 0;
  lines jsonb := '[]';
begin
  selections := public.validate_project_selection(p_items);
  select * into cfg from private.commerce_settings where id;
  hardware := exists (select 1 from jsonb_array_elements(selections->'items') i
    where (i->>'requiresShippingAddress')::boolean);
  if cfg.id is null or (hardware and
    (cfg.shipping_paise is null or cardinality(cfg.shipping_pin_prefixes) = 0)) then
    raise exception 'Checkout pricing or delivery is being configured.' using errcode = 'PT503';
  end if;
  shipping := case when hardware then cfg.shipping_paise else 0 end;
  serviceable := not hardware or (coalesce(p_pin, '') ~ '^[1-9][0-9]{5}$' and
    exists (select 1 from unnest(cfg.shipping_pin_prefixes) as prefix
      where prefix ~ '^[1-9][0-9]{0,5}$' and starts_with(p_pin, prefix)));
  for item in select value from jsonb_array_elements(selections->'items') order by value->>'projectSlug'
  loop
    if (item->>'requiresShippingAddress')::boolean and not exists (
      select 1 from public.project_packages p
      where p.id = (item->>'packageId')::uuid and p.delivery_fees_paise ? (item->>'deliveryMethod')
    ) then
      raise exception 'The hardware supplement has not been configured for this edition.' using errcode = 'PT503';
    end if;
    edition := edition + (item->>'unitPricePaise')::integer;
    kits := kits + (item->>'deliveryFeePaise')::integer;
    unit_tax := round((item->>'lineTotalPaise')::numeric * cfg.tax_bps /
      (10000 + case when cfg.tax_mode = 'included' then cfg.tax_bps else 0 end))::integer;
    tax := tax + unit_tax;
    lines := lines || jsonb_build_array(item || jsonb_build_object(
      'quantity', 1, 'taxPaise', unit_tax,
      'lineTotalPaise', (item->>'lineTotalPaise')::integer +
        case when cfg.tax_mode = 'added' then unit_tax else 0 end));
  end loop;
  shipping_tax := round(shipping::numeric * cfg.tax_bps /
    (10000 + case when cfg.tax_mode = 'included' then cfg.tax_bps else 0 end))::integer;
  tax := tax + shipping_tax;
  return jsonb_build_object('items', lines, 'currency', 'INR', 'editionPaise', edition,
    'hardwarePaise', kits, 'shippingPaise', shipping, 'shippingTaxPaise', shipping_tax,
    'taxPaise', tax, 'taxMode', cfg.tax_mode, 'taxBps', cfg.tax_bps,
    'totalPaise', edition + kits + shipping + case when cfg.tax_mode = 'added' then tax else 0 end,
    'requiresShipping', hardware, 'serviceable', serviceable);
end $$;

create function public.commerce_create_order(
  p_user uuid, p_mode text, p_items jsonb, p_pin text, p_reviewed_quote jsonb,
  p_contact jsonb, p_shipping jsonb, p_billing jsonb
)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  quote jsonb;
  item jsonb;
  order_key text;
  fingerprint text;
  current_order public.orders%rowtype;
  attempt public.checkout_attempts%rowtype;
  cfg private.commerce_settings%rowtype;
begin
  quote := public.commerce_quote(p_items, p_pin);
  if quote is distinct from p_reviewed_quote then
    raise exception 'Review the updated price before continuing.' using errcode = 'PT409';
  end if;
  if not (quote->>'serviceable')::boolean or ((quote->>'requiresShipping')::boolean and
    (p_shipping is null or p_shipping->>'pin' is distinct from p_pin)) or
    (not (quote->>'requiresShipping')::boolean and p_shipping is not null) then
    raise exception 'Enter a serviceable shipping address.' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(quote->'items') i
    where i->>'deliveryMethod' in ('digital','hybrid') and not exists (
      select 1 from public.project_deliverable_files f
      join private.project_deliverable_objects fobj on fobj.deliverable_id=f.id
      where f.project_id=i->>'projectId' and f.is_active
        and public.package_edition_rank(i->>'packageName') >= public.package_edition_rank(f.edition_name)
    )
  ) then
    raise exception 'A digital package is being prepared. Contact support before placing this order.' using errcode='PT503';
  end if;
  if (quote->>'totalPaise')::integer < 100 then
    raise exception 'Use a payable project configuration.' using errcode = '22023';
  end if;
  select md5(jsonb_agg(jsonb_build_array(i->'projectSlug',i->'packageId',i->'deliveryMethod')
    order by i->>'projectSlug')::text) into fingerprint from jsonb_array_elements(quote->'items') i;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  select * into current_order from public.orders o where o.user_id = p_user
    and o.checkout_fingerprint = fingerprint and o.status = 'pending_payment'
    order by o.created_at desc limit 1 for update;
  if found then
    return jsonb_build_object('orderId', current_order.id, 'existing', true);
  end if;
  if (select count(*) from public.orders o where o.user_id = p_user and o.checkout_fingerprint is not null
    and o.created_at > now() - interval '10 minutes') >= 8 then
    raise exception 'Please wait before starting another order.' using errcode = 'PT429';
  end if;
  select * into cfg from private.commerce_settings where id;
  order_key := 'LP-' || replace(gen_random_uuid()::text, '-', '');
  insert into public.orders (id,user_id,status,subtotal_paise,tax_paise,total_paise,currency,
    shipping_paise,shipping_address,billing_address,checkout_contact,pricing_snapshot,checkout_fingerprint)
  values (order_key,p_user,'pending_payment',(quote->>'editionPaise')::integer + (quote->>'hardwarePaise')::integer,
    (quote->>'taxPaise')::integer,(quote->>'totalPaise')::integer,'INR',(quote->>'shippingPaise')::integer,
    p_shipping,p_billing,p_contact,
    quote || jsonb_build_object('seller',jsonb_strip_nulls(jsonb_build_object(
      'name',cfg.seller_name,'address',cfg.seller_address,'taxId',cfg.seller_tax_id,'supportEmail',cfg.support_email))),
    fingerprint);
  for item in select value from jsonb_array_elements(quote->'items')
  loop
    insert into public.order_items (order_id,project_id,package_id,package_name,package_price_paise,
      item_total_paise,delivery_method,delivery_fee_paise,package_snapshot,checkout_line)
    values (order_key,item->>'projectId',(item->>'packageId')::uuid,item->>'packageName',
      (item->>'unitPricePaise')::integer,(item->>'lineTotalPaise')::integer,item->>'deliveryMethod',
      (item->>'deliveryFeePaise')::integer,item->'packageSnapshot',item);
  end loop;
  insert into public.checkout_attempts (order_id,provider_mode) values (order_key,p_mode) returning * into attempt;
  update public.orders set cashfree_order_id = attempt.provider_order_id where id = order_key;
  return jsonb_build_object('orderId',order_key,'existing',false);
end $$;

create function public.commerce_retry_expired(p_user uuid, p_order text, p_previous uuid)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  purchase public.orders%rowtype;
  attempt public.checkout_attempts%rowtype;
  quote jsonb;
  selections jsonb;
begin
  select * into purchase from public.orders where id = p_order and user_id = p_user for update;
  if not found or purchase.status <> 'pending_payment' then
    raise exception 'Order unavailable.' using errcode = 'PT404';
  end if;
  select * into attempt from public.checkout_attempts where order_id = p_order order by created_at desc limit 1;
  if attempt.id is distinct from p_previous then return; end if;
  if attempt.status <> 'expired' then
    raise exception 'Check the existing payment before trying again.' using errcode = 'PT409';
  end if;
  if (select count(*) from public.checkout_attempts where order_id = p_order) >= 10 then
    raise exception 'Contact support before starting another payment attempt.' using errcode = 'PT429';
  end if;
  select jsonb_agg(jsonb_build_object('projectSlug',i->'projectSlug','packageId',i->'packageId',
    'deliveryMethod',i->'deliveryMethod')) into selections from jsonb_array_elements(purchase.pricing_snapshot->'items') i;
  quote := public.commerce_quote(selections,purchase.shipping_address->>'pin');
  if quote is distinct from purchase.pricing_snapshot - 'seller' then
    raise exception 'The original order details have changed. Contact support to place this order safely.' using errcode = 'PT409';
  end if;
  insert into public.checkout_attempts (order_id,provider_mode)
    values (p_order,attempt.provider_mode) returning * into attempt;
  update public.orders set cashfree_order_id = attempt.provider_order_id where id = p_order;
end $$;

-- Browser refreshes share a short per-attempt reconciliation window.
create function public.commerce_claim_check(p_attempt uuid)
returns boolean language sql security invoker set search_path = '' as $$
  with claimed as (
    update public.checkout_attempts set last_checked_at = now()
    where id = p_attempt and (last_checked_at is null or last_checked_at < now() - interval '3 seconds')
    returning id
  ) select exists (select 1 from claimed)
$$;

-- Provider I/O happens before this transaction. The order lock protects all payment,
-- receipt, entitlement and fulfillment effects, including duplicate webhook delivery.
create function public.commerce_apply_payment(
  p_attempt uuid, p_event text, p_status text, p_payment_id text, p_paise integer,
  p_currency text, p_metadata jsonb
)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  purchase public.orders%rowtype;
  attempt public.checkout_attempts%rowtype;
  event_status public.payment_status_enum;
  confirmed_at timestamptz := now();
begin
  select * into purchase from public.orders
    where id = (select order_id from public.checkout_attempts where id = p_attempt) for update;
  if not found then raise exception 'Order unavailable.' using errcode = 'PT404'; end if;
  select * into strict attempt from public.checkout_attempts where id = p_attempt for update;
  if p_currency is distinct from purchase.currency or p_paise is distinct from purchase.total_paise
    or p_status not in ('processing','pending','paid','failed','cancelled','expired')
    or (p_status = 'paid' and coalesce(p_payment_id,'') !~ '^[0-9A-Za-z_-]{1,80}$') then
    raise exception 'Payment evidence does not match the order.' using errcode = '22023';
  end if;

  if purchase.status <> 'pending_payment' then
    if p_status = 'paid' and not exists (
      select 1 from public.checkout_attempts a where a.order_id = purchase.id
        and a.provider_payment_id = p_payment_id and a.status = 'paid'
    ) then
      -- A separately settled attempt is flagged for manual reconciliation. Never fulfill twice.
      insert into public.payment_events (order_id,event_id,event_type,status,amount_paise,raw_payload)
      values (purchase.id,p_event,'duplicate_settlement','successful',p_paise,p_metadata)
      on conflict(event_id) do nothing;
    end if;
    return;
  end if;
  if attempt.status = 'expired' and p_status <> 'paid' then return; end if;
  if p_status = 'processing' or (p_status = 'pending' and attempt.status = 'pending') then
    if attempt.status = 'created' then
      update public.checkout_attempts set status = 'processing' where id = p_attempt;
    end if;
    return;
  end if;
  event_status := case p_status when 'paid' then 'successful' when 'pending' then 'pending'
    else 'failed' end;
  insert into public.payment_events (order_id,event_id,event_type,status,amount_paise,raw_payload)
    values (purchase.id,p_event,p_status,event_status,p_paise,p_metadata) on conflict(event_id) do nothing;
  if not found then return; end if;

  if p_status <> 'paid' then
    update public.checkout_attempts set status = p_status, provider_payment_id = p_payment_id
      where id = p_attempt;
    return;
  end if;

  -- If a prior attempt settled late, record it and close the replacement locally.
  update public.checkout_attempts set status = 'expired' where order_id = purchase.id
    and id <> p_attempt and status <> 'expired';
  update public.checkout_attempts set status = 'paid', provider_payment_id = p_payment_id where id = p_attempt;
  update public.orders set status = 'paid', paid_at = confirmed_at,
    cashfree_order_id = attempt.provider_order_id where id = purchase.id;
  insert into public.order_documents (order_id,issued_at,snapshot)
    values (purchase.id,confirmed_at,jsonb_build_object('pricing',purchase.pricing_snapshot,
      'billing',purchase.billing_address,'contact',purchase.checkout_contact,
      'paymentReference',p_payment_id,'mode',attempt.provider_mode,'paidAt',confirmed_at,'layoutVersion',1));
  if purchase.shipping_address is not null then
    insert into public.order_fulfillments(order_id,address_snapshot)
      values (purchase.id,purchase.shipping_address);
  end if;
  insert into public.deliverable_entitlements
    (order_id,user_id,storage_path,file_name,file_type,file_size_bytes,catalog_file_id)
    select distinct purchase.id,purchase.user_id,'catalog:' || df.id::text,df.file_label,
      df.file_kind,df.file_size_bytes,df.id
    from public.order_items oi
    join public.project_deliverable_files df on df.project_id = oi.project_id and df.is_active
    join private.project_deliverable_objects f on f.deliverable_id = df.id
    where oi.order_id = purchase.id and oi.delivery_method in ('digital','hybrid')
      and public.package_edition_rank(oi.package_name) >= public.package_edition_rank(df.edition_name);
end $$;

-- Private implementation shared by file metadata and the signed download function.
create function private.commerce_file_access(p_file uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.project_deliverable_files f
    where f.id = p_file and f.is_active and (
      public.is_admin() or exists (
        select 1 from public.orders o join public.order_items i on i.order_id = o.id
        where i.project_id = f.project_id and o.status in ('paid','in_progress','qa_review','shipped','delivered')
          and public.package_edition_rank(i.package_name) >= public.package_edition_rank(f.edition_name)
          and ((o.checkout_fingerprint is null and (o.user_id = (select auth.uid()) or exists (
            select 1 from public.deliverable_entitlements d where d.order_id = o.id
              and d.user_id = (select auth.uid()) and d.is_active
          ))) or (o.checkout_fingerprint is not null and o.user_id = (select auth.uid())
            and i.delivery_method in ('digital','hybrid') and exists (
              select 1 from public.deliverable_entitlements d where d.order_id=o.id
                and d.catalog_file_id=f.id and d.user_id=(select auth.uid()) and d.is_active
            )))
      )
    )
  )
$$;
revoke all on function private.commerce_file_access(uuid) from public,anon;
grant execute on function private.commerce_file_access(uuid) to authenticated;
drop policy "Entitled purchasers read deliverable metadata" on public.project_deliverable_files;
create policy "Entitled purchasers read deliverable metadata" on public.project_deliverable_files
  for select to authenticated using ((select public.is_admin()) or private.commerce_file_access(id));

create or replace function public.authorize_project_deliverable(target uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare object_path_result text;
begin
  if auth.uid() is null or coalesce((nullif(current_setting('request.jwt.claims',true),'')::jsonb->>'is_anonymous')::boolean,false) then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;
  perform private.resource_rate('project-deliverable-download',20,60);
  if private.commerce_file_access(target) then
    select object_path into object_path_result from private.project_deliverable_objects where deliverable_id = target;
  end if;
  if object_path_result is null then raise exception 'File unavailable.' using errcode = '42501'; end if;
  return object_path_result;
end $$;

create function public.commerce_update_shipment(p_order text,p_status text,p_tracking text default null)
returns void language plpgsql security invoker set search_path='' as $$
declare current_status public.order_status_enum;
begin
  select status into current_status from public.orders where id=p_order for update;
  if not found or current_status not in ('paid','in_progress','qa_review','shipped','delivered') then
    raise exception 'Paid hardware order required.' using errcode='PT409';
  end if;
  if p_status not in ('dispatched','delivered') or (current_status='delivered' and p_status<>'delivered') then
    raise exception 'Invalid shipment transition.' using errcode='PT409';
  end if;
  update public.order_fulfillments set status=p_status,
    tracking_reference=coalesce(nullif(btrim(p_tracking),''),tracking_reference),
    dispatched_at=coalesce(dispatched_at,now())
    where order_id=p_order and (p_status='dispatched' or dispatched_at is not null);
  if not found then raise exception 'Dispatch hardware before confirming delivery.' using errcode='PT409'; end if;
  update public.orders set status=case p_status when 'dispatched' then 'shipped'::public.order_status_enum
    else 'delivered'::public.order_status_enum end where id=p_order;
end $$;

revoke all on function public.commerce_quote(jsonb,text),
  public.commerce_create_order(uuid,text,jsonb,text,jsonb,jsonb,jsonb,jsonb),
  public.commerce_retry_expired(uuid,text,uuid), public.commerce_claim_check(uuid),
  public.commerce_apply_payment(uuid,text,text,text,integer,text,jsonb),
  public.commerce_update_shipment(text,text,text) from public, anon, authenticated;
grant execute on function public.commerce_quote(jsonb,text),
  public.commerce_create_order(uuid,text,jsonb,text,jsonb,jsonb,jsonb,jsonb),
  public.commerce_retry_expired(uuid,text,uuid), public.commerce_claim_check(uuid),
  public.commerce_apply_payment(uuid,text,text,text,integer,text,jsonb),
  public.commerce_update_shipment(text,text,text) to service_role;
