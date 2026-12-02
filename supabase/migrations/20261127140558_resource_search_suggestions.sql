-- Prefix suggestions reuse the published-entries GIN index and caller RLS.
create function public.suggest_knowledge(term text, entry_kind text default null,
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
    or (entry_topic is not null and entry_topic not in ('purchases', 'files', 'delivery', 'changes', 'account')) then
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
revoke all on function public.suggest_knowledge(text, text, text, text) from public, anon, authenticated;
grant execute on function public.suggest_knowledge(text, text, text, text) to anon, authenticated;

