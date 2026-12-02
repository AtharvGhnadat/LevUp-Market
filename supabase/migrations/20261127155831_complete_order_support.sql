-- Extend the existing support workflow without rewriting historical tickets.
alter table public.customer_tickets
  add column project_id text references public.projects(id) on delete set null,
  drop constraint customer_tickets_topic_check,
  add constraint customer_tickets_topic_check check (topic in (
    'Order and payment', 'Digital downloads', 'Hardware delivery', 'Technical assistance',
    'Project customization', 'Account issues', 'Other',
    'Account', 'Order or project', 'Custom request', 'Account deletion'
  ));
create index support_ticket_project on public.customer_tickets (project_id) where project_id is not null;
grant insert (project_id) on public.customer_tickets to authenticated;

create or replace function private.validate_support_ticket()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' and auth.uid() is not null then
    perform private.resource_rate('create-ticket', 5, 3600);
    if new.order_id is not null and not exists (
      select 1 from public.orders o where o.id = new.order_id and o.user_id = new.user_id
    ) then
      raise exception 'Order unavailable.' using errcode = '42501';
    end if;
    if new.project_id is not null and not exists (
      select 1 from public.orders o join public.order_items i on i.order_id = o.id
      where o.user_id = new.user_id and i.project_id = new.project_id
        and (new.order_id is null or o.id = new.order_id)
        and o.status in ('paid', 'in_progress', 'qa_review', 'shipped', 'delivered')
    ) then
      raise exception 'Project unavailable.' using errcode = '42501';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.assigned_to is distinct from old.assigned_to and new.assigned_to is not null
      and not exists (select 1 from public.support_staff s where s.user_id = new.assigned_to and s.active) then
      raise exception 'Support assignment unavailable.' using errcode = '22023';
    end if;
    new.updated_at := clock_timestamp();
  end if;
  return new;
end;
$$;

-- Serialize retries of the same request before the insert trigger consumes its rate allowance.
create function public.submit_support_ticket(
  request_id uuid, issue_topic text, issue_subject text, issue_body text,
  related_order text default null, related_project text default null
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  saved_id uuid;
  cleaned_subject text := regexp_replace(issue_subject, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  cleaned_body text := regexp_replace(issue_body, '^[[:space:]]+|[[:space:]]+$', '', 'g');
begin
  if owner_id is null then raise insufficient_privilege; end if;
  if request_id is null or issue_topic not in (
    'Order and payment', 'Digital downloads', 'Hardware delivery', 'Technical assistance',
    'Project customization', 'Account issues', 'Other', 'Account deletion'
  ) or issue_topic is null or cleaned_subject is null or cleaned_body is null
    or length(cleaned_subject) not between 3 and 120
    or length(cleaned_body) not between 10 and 2000
    or length(related_order) not between 1 and 120
    or length(related_project) not between 1 and 120 then
    raise exception 'Invalid support request.' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(request_id::text, 24012));
  select t.id into saved_id from public.customer_tickets t
  where t.id = request_id and t.user_id = owner_id;
  if saved_id is not null then return saved_id; end if;

  insert into public.customer_tickets (id, topic, subject, body, order_id, project_id)
  values (request_id, issue_topic, cleaned_subject, cleaned_body, related_order, related_project)
  returning id into saved_id;
  return saved_id;
end;
$$;
revoke all on function public.submit_support_ticket(uuid, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_support_ticket(uuid, text, text, text, text, text) to authenticated;

create function private.record_support_creation()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notification_events (event_key, user_id, category, title, body)
  values ('support-created:' || new.id::text, new.user_id, 'support',
    'Support ticket created', 'Open My support tickets to track your request.')
  on conflict (event_key) do nothing;
  insert into public.audit_logs (actor_id, action, resource_type, resource_id, metadata)
  values (auth.uid(), 'insert', 'customer_tickets', new.id::text,
    jsonb_build_object('status', new.status));
  return new;
end;
$$;
revoke all on function private.record_support_creation() from public, anon, authenticated;
create trigger record_support_creation after insert on public.customer_tickets
  for each row execute function private.record_support_creation();

create or replace function private.notify_support_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notification_events (event_key, user_id, category, title, body)
  values ('support-status:' || gen_random_uuid()::text, new.user_id, 'support',
    case when new.status = 'closed' then 'Support ticket resolved' else 'Support ticket updated' end,
    'Open My support tickets to review its status.');
  return new;
end;
$$;
