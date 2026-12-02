  -- Private reference files use five fixed slots per submitted request.
  insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values ('custom-project-references','custom-project-references',false,10485760,
          array['application/pdf','image/png','image/jpeg','text/plain','text/csv']);

  create function public.owns_custom_reference(object_name text)
  returns boolean language sql stable set search_path='' as $$
    select object_name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[1-5]$'
      and split_part(object_name,'/',1) = (select auth.uid())::text
      and exists (
        select 1 from public.customer_requests
        where id = case when split_part(object_name,'/',2) ~
          '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then split_part(object_name,'/',2)::uuid end
        and user_id = (select auth.uid())
      );
  $$;
  revoke all on function public.owns_custom_reference(text) from public, anon;
  grant execute on function public.owns_custom_reference(text) to authenticated;

  create policy custom_reference_read on storage.objects for select to authenticated
  using (bucket_id='custom-project-references' and
    ((select public.is_admin()) or public.owns_custom_reference(name)));
  create policy custom_reference_insert on storage.objects for insert to authenticated
  with check (bucket_id='custom-project-references' and public.owns_custom_reference(name));
  create policy custom_reference_update on storage.objects for update to authenticated
  using (bucket_id='custom-project-references' and public.owns_custom_reference(name))
  with check (bucket_id='custom-project-references' and public.owns_custom_reference(name));
