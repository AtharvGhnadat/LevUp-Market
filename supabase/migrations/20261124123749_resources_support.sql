-- Public knowledge base and extensions to the existing private support workspace.
create schema if not exists private;
grant usage on schema private to anon, authenticated;

create table private.resource_rate_windows (
  operation text not null,
  principal text not null,
  window_start timestamptz not null,
  used integer not null,
  primary key (operation, principal)
);

create function private.resource_rate(operation text, max_calls integer, seconds integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  actor text := coalesce(auth.uid()::text, 'anonymous');
  stamp timestamptz := clock_timestamp();
  attempts integer;
begin
  insert into private.resource_rate_windows as limits values (operation, actor, stamp, 1)
  on conflict on constraint resource_rate_windows_pkey do update set
    used = case when limits.window_start <= stamp - make_interval(secs => seconds)
      then 1 else limits.used + 1 end,
    window_start = case when limits.window_start <= stamp - make_interval(secs => seconds)
      then stamp else limits.window_start end
  returning used into attempts;
  if attempts > max_calls then
    raise exception 'Please wait before trying again.' using errcode = 'PT429';
  end if;
end;
$$;
revoke all on function private.resource_rate(text, integer, integer) from public;
grant execute on function private.resource_rate(text, integer, integer) to anon, authenticated;

create table public.knowledge_entries (
  id uuid primary key default gen_random_uuid(),
  slug text not null check (length(slug) <= 80 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind text not null check (kind in ('guide', 'doc', 'help')),
  discipline text check (discipline in ('hardware', 'software', 'hybrid')),
  help_topic text check (help_topic is null or (kind = 'help' and help_topic in ('purchases', 'files', 'delivery', 'changes', 'account'))),
  title text not null check (length(btrim(title)) between 4 and 160),
  summary text not null check (length(btrim(summary)) between 12 and 400),
  body text not null check (length(btrim(body)) between 20 and 20000),
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', title), 'A') ||
    setweight(to_tsvector('english', summary), 'B') ||
    setweight(to_tsvector('english', coalesce(discipline, '')), 'B') ||
    setweight(to_tsvector('english', body), 'C')
  ) stored,
  unique (kind, slug)
);
create index knowledge_search on public.knowledge_entries using gin (search_vector) where published;
create index knowledge_browse on public.knowledge_entries (kind, discipline, updated_at desc, id) where published;
create index knowledge_help_topics on public.knowledge_entries (help_topic) where published and kind = 'help';
alter table public.knowledge_entries enable row level security;
revoke all on public.knowledge_entries from public, anon, authenticated;
grant select on public.knowledge_entries to anon, authenticated;
grant insert (slug, kind, discipline, help_topic, title, summary, body, published),
  update (slug, kind, discipline, help_topic, title, summary, body, published) on public.knowledge_entries to authenticated;
create policy published_knowledge on public.knowledge_entries for select to anon, authenticated using (published);
create policy staff_knowledge_read on public.knowledge_entries for select to authenticated using ((select public.is_admin()));
create policy staff_knowledge_insert on public.knowledge_entries for insert to authenticated with check ((select public.is_admin()));
create policy staff_knowledge_update on public.knowledge_entries for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create trigger update_knowledge_timestamp before update on public.knowledge_entries
  for each row execute function public.handle_updated_at();

create function public.search_knowledge(term text default '', entry_kind text default null,
  entry_discipline text default null, page_number integer default 1, entry_topic text default null)
returns table (slug text, kind text, discipline text, title text, summary text)
language plpgsql security invoker set search_path = '' as $$
declare keywords tsquery;
begin
  if term is null or length(term) > 120 or page_number is null or page_number not between 1 and 100
    or (entry_kind is not null and entry_kind not in ('guide', 'doc', 'help'))
    or (entry_discipline is not null and entry_discipline not in ('hardware', 'software', 'hybrid'))
    or (entry_topic is not null and entry_topic not in ('purchases', 'files', 'delivery', 'changes', 'account')) then
    raise exception 'Invalid search.' using errcode = '22023';
  end if;
  perform private.resource_rate('knowledge-search', case when auth.uid() is null then 360 else 60 end, 60);
  keywords := websearch_to_tsquery('english', btrim(term));
  return query select e.slug, e.kind, e.discipline, e.title, e.summary
    from public.knowledge_entries e
    where e.published
      and (entry_kind is null or e.kind = entry_kind)
      and (entry_discipline is null or e.discipline = entry_discipline)
      and (entry_topic is null or e.help_topic = entry_topic)
      and (btrim(term) = '' or e.search_vector @@ keywords)
    order by ts_rank(e.search_vector, keywords) desc, e.updated_at desc, e.id
    limit 13 offset (page_number - 1) * 12;
end;
$$;
revoke all on function public.search_knowledge(text, text, text, integer, text) from public;
grant execute on function public.search_knowledge(text, text, text, integer, text) to anon, authenticated;

create table public.support_staff (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  label text not null check (length(btrim(label)) between 2 and 80),
  active boolean not null default true
);
alter table public.support_staff enable row level security;
revoke all on public.support_staff from public, anon, authenticated;
grant select on public.support_staff to authenticated;
grant all on public.support_staff to service_role;
create policy support_staff_visibility on public.support_staff for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

alter table public.customer_tickets
  add column order_id text references public.orders(id) on delete set null,
  add column assigned_to uuid references public.support_staff(user_id) on delete set null,
  add column updated_at timestamptz not null default now();
create index support_ticket_assignment on public.customer_tickets (assigned_to, status, updated_at desc);
create index support_ticket_order on public.customer_tickets (order_id) where order_id is not null;
grant insert (order_id), update (assigned_to, status) on public.customer_tickets to authenticated;
create policy support_assigned_ticket_read on public.customer_tickets for select to authenticated
  using ((select public.is_admin()) or (
    assigned_to = (select auth.uid()) and exists (
      select 1 from public.support_staff s where s.user_id = (select auth.uid()) and s.active
    )
  ));
create policy support_assigned_ticket_update on public.customer_tickets for update to authenticated
  using ((select public.is_admin()) or (
    assigned_to = (select auth.uid()) and exists (
      select 1 from public.support_staff s where s.user_id = (select auth.uid()) and s.active
    )
  ))
  with check ((select public.is_admin()) or (
    assigned_to = (select auth.uid()) and exists (
      select 1 from public.support_staff s where s.user_id = (select auth.uid()) and s.active
    )
  ));

create function private.validate_support_ticket()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op = 'INSERT' and auth.uid() is not null then
    perform private.resource_rate('create-ticket', 5, 3600);
    if new.order_id is not null and not exists (
      select 1 from public.orders o where o.id = new.order_id and o.user_id = new.user_id
    ) then
      raise exception 'Order unavailable.' using errcode = '42501';
    end if;
  elsif tg_op = 'UPDATE' then
    if (new.assigned_to is distinct from old.assigned_to) and new.assigned_to is not null
      and not exists (select 1 from public.support_staff s where s.user_id = new.assigned_to and s.active) then
      raise exception 'Support assignment unavailable.' using errcode = '22023';
    end if;
    new.updated_at := clock_timestamp();
  end if;
  return new;
end;
$$;
revoke all on function private.validate_support_ticket() from public;
create trigger validate_support_ticket before insert or update on public.customer_tickets
  for each row execute function private.validate_support_ticket();

alter table public.customer_support_replies
  add column author_id uuid references public.profiles(id) on delete set null,
  add column author_role text not null default 'support' check (author_role in ('customer', 'support'));
create index support_message_author on public.customer_support_replies (author_id) where author_id is not null;
grant insert (id, ticket_id, body) on public.customer_support_replies to authenticated;
create policy support_conversation_read on public.customer_support_replies for select to authenticated
  using (exists (select 1 from public.customer_tickets t where t.id = ticket_id));
create policy support_conversation_write on public.customer_support_replies for insert to authenticated
  with check (author_id = (select auth.uid()) and exists (
    select 1 from public.customer_tickets t where t.id = ticket_id and t.status <> 'closed'
  ));
create function private.identify_support_author()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare actor uuid := auth.uid();
declare ticket_owner uuid;
begin
  if current_user <> 'authenticated' or actor is null then return new; end if;
  select t.user_id into ticket_owner from public.customer_tickets t
  where t.id = new.ticket_id and t.status <> 'closed';
  if ticket_owner is null then raise exception 'Ticket unavailable.' using errcode = '42501'; end if;
  perform private.resource_rate('support-message', 20, 600);
  new.author_id := actor;
  new.author_role := case when ticket_owner = actor then 'customer' else 'support' end;
  return new;
end;
$$;
revoke all on function private.identify_support_author() from public;
create trigger identify_support_author before insert on public.customer_support_replies
  for each row execute function private.identify_support_author();
drop trigger notify_reply on public.customer_support_replies;
create trigger notify_reply after insert on public.customer_support_replies
  for each row when (new.author_role = 'support') execute function public.customer_notification_event();

create function private.notify_support_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notification_events (event_key, user_id, category, title, body)
  values ('support-status:' || gen_random_uuid()::text, new.user_id, 'support',
    'Support ticket updated', 'Open My support tickets to review its status.');
  return new;
end;
$$;
revoke all on function private.notify_support_status() from public;
create trigger notify_support_status after update of status on public.customer_tickets
  for each row when (old.status is distinct from new.status)
  execute function private.notify_support_status();

create table public.knowledge_files (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.knowledge_entries(id) on delete cascade,
  -- Catalog projects use text identifiers, including IDs that are not UUIDs.
  project_id text references public.projects(id) on delete restrict,
  uploaded_by uuid references public.profiles(id) on delete set null,
  file_name text not null check (length(file_name) between 1 and 120),
  object_path text not null unique,
  created_at timestamptz not null default now()
);
create index knowledge_files_entry on public.knowledge_files (entry_id);
create index knowledge_files_project on public.knowledge_files (project_id);
alter table public.knowledge_files enable row level security;
revoke all on public.knowledge_files from public, anon, authenticated;
grant select on public.knowledge_files to authenticated;
grant all on public.knowledge_files to service_role;
create policy authorized_knowledge_files on public.knowledge_files for select to authenticated
  using ((select public.is_admin()) or (
    exists (select 1 from public.knowledge_entries e where e.id = entry_id and e.kind = 'doc' and e.published)
    and (project_id is null or exists (
      select 1 from public.deliverable_entitlements d join public.orders o on o.id = d.order_id
      join public.order_items i on i.order_id = o.id
      where d.user_id = (select auth.uid()) and o.user_id = (select auth.uid())
        and d.is_active and d.storage_path = object_path
        and o.status in ('paid', 'in_progress', 'qa_review', 'shipped', 'delivered')
        and i.project_id = knowledge_files.project_id
    ))
  ));
-- Entitlement policies already restrict which rows an authenticated customer can read.
grant select (storage_path) on public.deliverable_entitlements to authenticated;

create table public.support_attachments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.customer_tickets(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  file_name text not null check (length(file_name) between 1 and 120),
  object_path text not null unique,
  created_at timestamptz not null default now()
);
create index support_attachments_ticket on public.support_attachments (ticket_id, created_at);
alter table public.support_attachments enable row level security;
revoke all on public.support_attachments from public, anon, authenticated;
grant select on public.support_attachments to authenticated;
grant all on public.support_attachments to service_role;
create policy support_attachment_visibility on public.support_attachments for select to authenticated
  using (exists (select 1 from public.customer_tickets t where t.id = ticket_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('knowledge-files', 'knowledge-files', false, 5242880, array['application/pdf']),
  ('support-attachments', 'support-attachments', false, 5242880, array['application/pdf', 'image/png', 'image/jpeg']);

create function public.authorize_resource_file(operation text, target uuid)
returns text language plpgsql security invoker set search_path = '' as $$
declare object_name text;
begin
  if auth.uid() is null then raise exception 'Authentication required.' using errcode = '42501'; end if;
  if operation = 'upload-support' then
    if exists (select 1 from public.customer_tickets t where t.id = target and t.status <> 'closed')
      and (select count(*) from public.support_attachments a where a.ticket_id = target) < 10 then
      perform private.resource_rate('support-upload', 10, 600);
      return target::text;
    end if;
  elsif operation = 'upload-doc' then
    if public.is_admin() and exists (select 1 from public.knowledge_entries e where e.id = target and e.kind = 'doc') then
      perform private.resource_rate('knowledge-upload', 15, 600);
      return target::text;
    end if;
  elsif operation = 'download-support' then
    select a.object_path into object_name from public.support_attachments a where a.id = target;
  elsif operation = 'download-doc' then
    select a.object_path into object_name from public.knowledge_files a where a.id = target;
  end if;
  if object_name is null then raise exception 'File unavailable.' using errcode = '42501'; end if;
  perform private.resource_rate('resource-download', 30, 60);
  return object_name;
end;
$$;
revoke all on function public.authorize_resource_file(text, uuid) from public, anon;
grant execute on function public.authorize_resource_file(text, uuid) to authenticated;

create function private.enforce_attachment_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.ticket_id::text, 24011));
  if not exists (
    select 1 from public.customer_tickets t where t.id = new.ticket_id and t.status <> 'closed'
    and (new.author_id is null or t.user_id = new.author_id or exists (
      select 1 from public.support_staff s where s.user_id = new.author_id and s.user_id = t.assigned_to and s.active
    ) or exists (select 1 from public.admin_users a where a.user_id = new.author_id and a.is_active))
    for share
  ) then
    raise exception 'Ticket unavailable.' using errcode = '42501';
  end if;
  if (select count(*) from public.support_attachments a where a.ticket_id = new.ticket_id) >= 10 then
    raise exception 'Attachment limit reached.' using errcode = '22023';
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_attachment_limit() from public;
create trigger enforce_attachment_limit before insert on public.support_attachments
  for each row execute function private.enforce_attachment_limit();

create function private.audit_resource_action()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  details jsonb;
begin
  if tg_table_name = 'customer_support_replies' then
    actor := coalesce(actor, new.author_id);
  elsif tg_table_name = 'knowledge_files' then
    actor := coalesce(actor, new.uploaded_by);
  elsif tg_table_name = 'knowledge_entries' then
    details := jsonb_build_object('published', new.published, 'kind', new.kind);
  elsif tg_table_name = 'customer_tickets' then
    details := jsonb_build_object('status', new.status, 'assignment_changed', new.assigned_to is distinct from old.assigned_to);
  end if;
  insert into public.audit_logs (actor_id, action, resource_type, resource_id, metadata)
  values (actor, lower(tg_op), tg_table_name, new.id::text, details);
  return new;
end;
$$;
revoke all on function private.audit_resource_action() from public;
create trigger audit_knowledge after insert or update on public.knowledge_entries
  for each row execute function private.audit_resource_action();
create trigger audit_support_ticket after update of status, assigned_to on public.customer_tickets
  for each row when (new.status is distinct from old.status or new.assigned_to is distinct from old.assigned_to)
  execute function private.audit_resource_action();
create trigger audit_support_response after insert on public.customer_support_replies
  for each row when (new.author_role = 'support') execute function private.audit_resource_action();
create trigger audit_knowledge_upload after insert on public.knowledge_files
  for each row execute function private.audit_resource_action();

-- Initial editorial content, shared with the localhost resource preview.
insert into public.knowledge_entries (slug, kind, discipline, help_topic, title, summary, body, published)
select slug, kind, discipline, help_topic, title, summary, body, true
from jsonb_to_recordset($levup_seed$
[
  {
    "slug": "choose-an-engineering-project",
    "kind": "guide",
    "discipline": null,
    "title": "How to choose the right engineering project",
    "summary": "Compare the skills, tools, delivery format, and support each package requires.",
    "body": "Start with the outcome you need to demonstrate. If it depends on a particular controller, operating system, or sensor, filter the catalog for that requirement first.\n\nRead the selected package before purchasing. A digital package may include source files and setup instructions. A kit or assembled build may include physical components. The listing should specify what is included, what you will need separately, and whether delivery and setup support are available.\n\nChoose custom development when a ready-made design cannot meet a required constraint. Include the deadline, success criteria, and interfaces in your project brief."
  },
  {
    "slug": "sensor-integration",
    "kind": "guide",
    "discipline": "hardware",
    "title": "Sensor integration and setup guide",
    "summary": "Check pin assignments, voltage levels, and signal behavior before integrating a sensor.",
    "body": "Review the board and sensor data sheets and compare their supply and logic-voltage limits. With power disconnected, wire power, a shared ground, and the documented signal pins. Use a level shifter if either device requires one.\n\nStart with one sensor and a minimal readout. Confirm readings at several known positions or conditions. Record the pins and expected range before connecting the rest of the project."
  },
  {
    "slug": "development-environment",
    "kind": "guide",
    "discipline": "software",
    "title": "Setting up the development environment",
    "summary": "Install the correct runtime, dependencies, and tools for your project.",
    "body": "Open the project README and confirm the supported runtime, toolchain, and version. Install dependencies with the lockfile and copy the sample configuration to a local file. Keep passwords and service credentials out of source control.\n\nRun the documented build and a minimal example before making changes. Record any setup differences so a teammate can reproduce the same environment."
  },
  {
    "slug": "integrate-a-hybrid-build",
    "kind": "guide",
    "discipline": "hybrid",
    "title": "Building a complete system: hardware + software",
    "summary": "Connect a working device to its software and verify the complete workflow.",
    "body": "Test the hardware and software independently first. Agree on the interface, data format, update interval, and expected behavior when the connection drops.\n\nConnect the two with a minimal test, log the inputs and outputs, and exercise both a normal run and a restart. Document the tested firmware and application versions with the final build."
  },
  {
    "slug": "hardware-setup-checklist",
    "kind": "doc",
    "discipline": "hardware",
    "title": "Hardware project setup checklist",
    "summary": "Review the bill of materials, wiring, power, and first-boot checks.",
    "body": "Match part numbers and quantities against the package bill of materials. Use the diagram for the specific board revision. Check each connection with power off, including supply polarity and ground.\n\nUse the documented power supply and boot the controller with only essential peripherals attached. Add components one at a time and check the expected behavior after each change."
  },
  {
    "slug": "software-configuration",
    "kind": "doc",
    "discipline": "software",
    "title": "Software configuration and integration",
    "summary": "Find application setup, dependency, and integration checks.",
    "body": "Use the package README to locate environment options and required credentials. Keep configuration values in the documented local environment file and use a development account for external integrations.\n\nConfirm the application can boot, check one representative input and output, and record any integration services that need separate setup."
  },
  {
    "slug": "system-commissioning",
    "kind": "doc",
    "discipline": "hybrid",
    "title": "Hybrid system commissioning checklist",
    "summary": "Verify firmware, communications, and the end-to-end workflow before handoff.",
    "body": "Record the hardware revision, firmware version, application version, and interface settings. Check that the hardware reports a known input and the software displays it correctly.\n\nSwitch the device off and on and confirm the system reconnects. Capture the expected signal states and attach them to the handoff notes."
  },
  {
    "slug": "accessing-project-files",
    "kind": "help",
    "help_topic": "files",
    "discipline": null,
    "title": "Accessing files after purchase",
    "summary": "Find digital deliverables and resolve missing file access.",
    "body": "Sign in with the same account you used for the order and open My Projects. Active deliverables for that account appear with the purchase. Protected documentation downloads use short-lived links. Open the project documentation again to generate a fresh download when a link expires.\n\nIf a file has not appeared, check the order status and the selected package. Contact support with the order reference and the file you expected. Keep passwords and payment details out of the message."
  },
  {
    "slug": "what-a-package-includes",
    "kind": "help",
    "help_topic": "purchases",
    "discipline": null,
    "title": "What does a project package include?",
    "summary": "Find the exact files, hardware, and assistance included in a package.",
    "body": "Each package describes its own deliverables. Review the contents, delivery format, and support terms on the project page before checkout. When a component or file is essential to your work, confirm it is listed in the package you select."
  },
  {
    "slug": "delivery-and-tracking",
    "kind": "help",
    "help_topic": "delivery",
    "discipline": null,
    "title": "Where can I check my delivery?",
    "summary": "Check your account for order status and request help with delivery.",
    "body": "Open My Orders from your account and select the order. Digital files and physical packages have different delivery timelines. Check the package terms for the expected schedule. If the status is unclear, open a support ticket and associate the order."
  },
  {
    "slug": "request-a-project-change",
    "kind": "help",
    "help_topic": "changes",
    "discipline": null,
    "title": "How do I request a project change?",
    "summary": "Tell the team what changed and ask for a revised scope.",
    "body": "Open support from your account and include the current project or custom request reference. Describe what you want changed and whether it affects your deadline. The team will review the revision and confirm any scope, cost, or timing implications before it proceeds."
  }
]
$levup_seed$::jsonb) as content(slug text, kind text, discipline text, help_topic text, title text, summary text, body text);
