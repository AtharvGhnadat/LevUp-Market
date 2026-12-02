-- Extend the existing Help Center taxonomy while preserving published articles and RLS.
alter table public.knowledge_entries
  drop constraint knowledge_entries_check,
  add constraint knowledge_entries_help_topic_check check (
    help_topic is null or (kind = 'help' and help_topic in (
      'purchases', 'files', 'delivery', 'changes', 'account', 'technical'
    ))
  );

-- Retain caller RLS, publication checks, ranking, permissions and request limits.

create or replace function public.search_knowledge(term text default '', entry_kind text default null,
  entry_discipline text default null, page_number integer default 1, entry_topic text default null)
returns table (slug text, kind text, discipline text, title text, summary text)
language plpgsql security invoker set search_path = '' as $$
declare keywords tsquery;
begin
  if term is null or length(term) > 120 or page_number is null or page_number not between 1 and 100
    or (entry_kind is not null and entry_kind not in ('guide', 'doc', 'help'))
    or (entry_discipline is not null and entry_discipline not in ('hardware', 'software', 'hybrid'))
    or (entry_topic is not null and entry_topic not in ('purchases', 'files', 'delivery', 'changes', 'account', 'technical')) then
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

create or replace function public.suggest_knowledge(term text, entry_kind text default null,
  entry_discipline text default null, entry_topic text default null)
returns table (slug text, kind text, discipline text, title text, summary text)
language plpgsql security invoker set search_path = '' as $$
declare
  prefix_terms text;
  keywords tsquery;
begin
  if term is null or length(term) > 120
    or (entry_kind is not null and entry_kind not in ('guide', 'doc', 'help'))
    or (entry_discipline is not null and entry_discipline not in ('hardware', 'software', 'hybrid'))
    or (entry_topic is not null and entry_topic not in ('purchases', 'files', 'delivery', 'changes', 'account', 'technical')) then
    raise exception 'Invalid search.' using errcode = '22023';
  end if;
  if length(btrim(term)) < 2 then return; end if;
  -- Derive and quote lexemes so punctuation from the input never becomes query syntax.
  select string_agg(quote_literal(word) || ':*', ' & ' order by word)
    into prefix_terms
    from unnest(tsvector_to_array(to_tsvector('english', term))) as words(word);
  if prefix_terms is null then return; end if;
  keywords := to_tsquery('simple', prefix_terms);
  perform private.resource_rate('knowledge-suggest', case when auth.uid() is null then 360 else 60 end, 60);
  return query select e.slug, e.kind, e.discipline, e.title, e.summary
    from public.knowledge_entries e
    where e.published
      and e.search_vector @@ keywords
      and (entry_kind is null or e.kind = entry_kind)
      and (entry_discipline is null or e.discipline = entry_discipline)
      and (entry_topic is null or e.help_topic = entry_topic)
    order by ts_rank(e.search_vector, keywords) desc, e.updated_at desc, e.id
    limit 6;
end;
$$;

-- Add the missing starting answers without replacing editorial changes.
insert into public.knowledge_entries (slug, kind, help_topic, title, summary, body, published)
values
  ('troubleshoot-a-download', 'help', 'files',
   'What should I do if a download fails?',
   'Check the account used to buy the package and open a fresh link.',
   'Sign in with the account used for the order. Open My Projects and check that the file is listed for the purchased package. If a protected documentation link expired, open the documentation again and request a fresh link. If a file still does not open, contact support with the order reference, file name, and what happened.',
   true),
  ('contact-technical-support', 'help', 'technical',
   'How can I contact technical support?',
   'Open a technical assistance ticket and include details that help diagnose the issue.',
   'Open Contact Support in Resources and sign in. Choose Technical assistance and describe what you expected, what happened, and any error message you saw. If the issue relates to an order or purchased project, select it in the form. You can follow the conversation in My support tickets. Keep passwords and payment details out of your message.',
   true),
  ('recover-account-access', 'help', 'account',
   'What if I cannot sign in to my account?',
   'Use the sign-in method you originally used or request a password reset.',
   'Check that you are using the email address associated with your LevUp account. If you used Google, continue with the same Google account. If you used a password, choose Forgot password on the sign-in page and follow the instructions. If you still need help, use the contact options on the site and avoid sharing your password or verification links.',
   true)
on conflict (kind, slug) do nothing;
