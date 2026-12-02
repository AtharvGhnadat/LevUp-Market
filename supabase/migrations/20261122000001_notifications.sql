-- Persist the inbox and enqueue device delivery in the same transaction as the business event.
create table public.notification_preferences (
 user_id uuid primary key references public.profiles(id) on delete cascade default auth.uid(),
 muted text[] not null default '{}', promotions boolean not null default false,
 check (muted <@ array['account','orders','payments','deliverables','custom','support']::text[])
);
create table public.user_push_tokens (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
 token text not null unique check(length(token) between 32 and 4096), last_seen_at timestamptz not null default now(), invalidated_at timestamptz
);
create index push_token_owner on public.user_push_tokens(user_id);
create table public.notification_events (
 event_key text primary key check(length(event_key) between 1 and 256), user_id uuid not null references public.profiles(id) on delete cascade,
 category text not null check(category in ('account','orders','payments','deliverables','custom','support','promotions')),
 title text not null check(length(title) between 1 and 120), body text not null check(length(body) between 1 and 500),
 created_at timestamptz not null default now()
);
create table public.notifications (
 id bigint generated always as identity primary key, event_key text not null unique references public.notification_events(event_key) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade, category text not null, title text not null, body text not null,
 created_at timestamptz not null default now(), read_at timestamptz, archived_at timestamptz
);
create index inbox_owner_page on public.notifications(user_id,id desc) where archived_at is null;
create index inbox_unread on public.notifications(user_id) where archived_at is null and read_at is null;
create table public.notification_deliveries (
 id bigint generated always as identity primary key, notification_id bigint not null references public.notifications(id) on delete cascade,
 push_token_id uuid not null references public.user_push_tokens(id) on delete cascade, unique(notification_id,push_token_id),
 status text not null default 'queued' check(status in ('queued','accepted','failed','skipped')),
 attempts integer not null default 0, next_attempt_at timestamptz not null default now(), last_attempt_at timestamptz,
 provider_message_id text, error_code text, delivered_to_provider_at timestamptz
);
create index push_pending on public.notification_deliveries(next_attempt_at,id) where status='queued';
create index push_delivery_device on public.notification_deliveries(push_token_id);
alter table public.notification_events enable row level security;
alter table public.notification_deliveries enable row level security;
alter table public.notifications enable row level security;
alter table public.user_push_tokens enable row level security;
alter table public.notification_preferences enable row level security;
revoke all on public.notification_events,public.notification_deliveries,public.notifications,public.user_push_tokens,public.notification_preferences from public,anon,authenticated;
grant select, update(read_at,archived_at) on public.notifications to authenticated;
grant select,insert(user_id,muted,promotions),update(muted,promotions) on public.notification_preferences to authenticated;
create policy inbox_read on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy inbox_mark on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy own_preferences on public.notification_preferences to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create function public.set_push_device(device_token text, enabled boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise insufficient_privilege; end if;
 if enabled then
   insert into public.user_push_tokens(token,user_id) values(device_token,auth.uid())
   on conflict(token) do update set last_seen_at=now(),invalidated_at=null where public.user_push_tokens.user_id=auth.uid();
   if not found then raise exception 'Device requires renewal'; end if;
 else
   delete from public.user_push_tokens where token=device_token and user_id=auth.uid();
 end if;
end $$;
revoke all on function public.set_push_device(text,boolean) from public,anon;
grant execute on function public.set_push_device(text,boolean) to authenticated;

create function public.queue_notification() returns trigger language plpgsql security definer set search_path='' as $$
declare nid bigint; prefs public.notification_preferences;
begin
 select * into prefs from public.notification_preferences where user_id=new.user_id;
 if new.category='promotions' and not coalesce(prefs.promotions,false) then return new; end if;
 insert into public.notifications(event_key,user_id,category,title,body) values(new.event_key,new.user_id,new.category,new.title,new.body) returning id into nid;
 if not(new.category=any(coalesce(prefs.muted,'{}'))) then
 insert into public.notification_deliveries(notification_id,push_token_id) select nid,id from public.user_push_tokens where user_id=new.user_id and invalidated_at is null;
 end if;
 return new;
end $$;
revoke all on function public.queue_notification() from public,anon,authenticated;
create trigger queue_notification after insert on public.notification_events for each row execute function public.queue_notification();

create function public.customer_notification_event() returns trigger language plpgsql security definer set search_path='' as $$
declare owner_id uuid; cat text; heading text; detail text; event_id text;
begin
 event_id:=tg_table_name||':'||new.id::text;
 case tg_table_name
 when 'profiles' then owner_id:=new.id; cat:='account'; heading:='Welcome to LevUp Projects'; detail:='Your customer workspace is ready.';
 when 'orders' then
   if new.status='draft' then return new; end if;
   owner_id:=new.user_id; cat:='orders'; heading:='Order update'; detail:='Order status: '||replace(new.status::text,'_',' ')||'.';
 when 'payment_events' then
   select user_id into strict owner_id from public.orders where id=new.order_id;
   cat:='payments';heading:='Payment update';detail:='Payment status: '||new.status::text||'.';
 when 'customer_requests' then owner_id:=new.user_id;cat:='custom';heading:='Custom project update';detail:='Request status: '||replace(new.status,'_',' ')||'.';
 when 'deliverable_entitlements' then
   if not new.is_active then return new; end if;
   owner_id:=new.user_id;cat:='deliverables';heading:='Project files available';detail:='Open My projects to review your deliverables.';
 when 'customer_support_replies' then
   select user_id into strict owner_id from public.customer_tickets where id=new.ticket_id;
   cat:='support';heading:='Support replied';detail:='A reply is waiting in Messages.';
 end case;
 if tg_op='UPDATE' then event_id:=event_id||':'||gen_random_uuid()::text; end if;
 insert into public.notification_events(event_key,user_id,category,title,body) values(event_id,owner_id,cat,heading,detail) on conflict(event_key) do nothing;
 return new;
end $$;
revoke all on function public.customer_notification_event() from public,anon,authenticated;
create trigger notify_profile after insert on public.profiles for each row execute function public.customer_notification_event();
create trigger notify_order after insert on public.orders for each row execute function public.customer_notification_event();
create trigger notify_order_status after update of status on public.orders for each row when(old.status is distinct from new.status) execute function public.customer_notification_event();
create trigger notify_payment after insert on public.payment_events for each row execute function public.customer_notification_event();
create trigger notify_request after insert on public.customer_requests for each row execute function public.customer_notification_event();
create trigger notify_request_status after update of status on public.customer_requests for each row when(old.status is distinct from new.status) execute function public.customer_notification_event();
create trigger notify_files after insert on public.deliverable_entitlements for each row execute function public.customer_notification_event();
create trigger notify_reply after insert on public.customer_support_replies for each row execute function public.customer_notification_event();
