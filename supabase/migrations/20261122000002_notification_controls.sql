create function public.set_notification_preference(topic text, enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or enabled is null or topic is null or topic not in
 ('account','orders','payments','deliverables','custom','support','promotions') then raise invalid_parameter_value; end if;
 insert into public.notification_preferences(user_id) values(auth.uid()) on conflict do nothing;
 if topic='promotions' then
   update public.notification_preferences set promotions=enabled where user_id=auth.uid();
 else
   update public.notification_preferences set muted=case when enabled then array_remove(muted,topic)
     when topic=any(muted) then muted else array_append(muted,topic) end where user_id=auth.uid();
 end if;
end $$;
revoke all on function public.set_notification_preference(text,boolean) from public,anon;
grant execute on function public.set_notification_preference(text,boolean) to authenticated;

create function public.account_security_notification() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.profiles where id=new.id) then
   insert into public.notification_events(event_key,user_id,category,title,body)
   values ('security:'||gen_random_uuid(),new.id,'account','Account security update','Your sign-in details changed. Contact support if you did not make this change.');
 end if;
 return new;
end $$;
revoke all on function public.account_security_notification() from public,anon,authenticated;
create trigger notify_security after update on auth.users for each row
 when (old.email is distinct from new.email or (to_jsonb(old)->>'encrypted_password') is distinct from (to_jsonb(new)->>'encrypted_password'))
 execute function public.account_security_notification();

create index notification_events_owner on public.notification_events(user_id);
-- Editorial and workflow updates without a dedicated status column originate in a trusted backend.
-- source_id identifies one durable producer event across retries.
create function public.publish_workspace_update(kind text, entity_id uuid, source_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare recipient uuid; topic text; heading text; detail text;
begin
 if source_id is null then raise invalid_parameter_value; end if;
 case
 when kind in ('documentation_updated','revision_available') then
   select user_id into strict recipient from public.deliverable_entitlements where id=entity_id and is_active;
   topic:='deliverables'; detail:='Open My projects for the latest files.';
   heading:=case kind when 'revision_available' then 'Project revision available' else 'Documentation updated' end;
 when kind in ('details_requested','quotation_approved','milestone_updated','deliverables_ready') then
   select user_id into strict recipient from public.customer_requests where id=entity_id;
   topic:='custom';detail:='Open Custom requests for your project.';
   heading:=case kind when 'details_requested' then 'Additional details requested' when 'quotation_approved' then 'Quotation approved'
      when 'milestone_updated' then 'Development milestone updated' else 'Custom project deliverables available' end;
 when kind in ('new_project','offer','announcement') then
   select id into strict recipient from public.profiles where id=entity_id;
   topic:='promotions';detail:='Explore the latest updates from LevUp Projects.';
   heading:=case kind when 'new_project' then 'New project available' when 'offer' then 'New project offer' else 'LevUp announcement' end;
 else raise invalid_parameter_value;
 end case;
 insert into public.notification_events(event_key,user_id,category,title,body)
 values(kind||':'||entity_id||':'||source_id,recipient,topic,heading,detail) on conflict do nothing;
end $$;
revoke all on function public.publish_workspace_update(text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.publish_workspace_update(text,uuid,uuid) to service_role;
revoke all on public.notification_events from service_role;
