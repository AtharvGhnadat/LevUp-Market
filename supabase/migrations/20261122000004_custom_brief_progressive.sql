alter table public.customer_requests
  add column reference_number bigint generated always as identity unique;

-- Keep existing request payloads valid while enforcing the new brief on every write.
alter table public.customer_requests drop constraint customer_requests_specification_check;
alter table public.customer_requests add constraint customer_requests_specification_check check ((
  jsonb_typeof(specification) = 'object'
  and octet_length(specification::text) <= 48000
  and specification ?& array['requirements','expectedFunctionality','classification','deliverables']
  and jsonb_typeof(specification->'requirements') = 'string'
  and jsonb_typeof(specification->'expectedFunctionality') = 'string'
  and specification->>'classification' in ('hardware','software','hybrid')
  and jsonb_typeof(specification->'deliverables') = 'array'
  and (specification - array['classification','requirements','expectedFunctionality','techStack','hardwareSpecs',
      'academicContext','budgetRange','targetDeliveryDate','deliverables','referenceProjectSlug','requestKind','briefDetails']) = '{}'::jsonb
  and case
    when not (specification ? 'briefDetails') then
      char_length(btrim(specification->>'requirements')) >= 30
      and char_length(btrim(specification->>'expectedFunctionality')) >= 15
      and jsonb_array_length(specification->'deliverables') > 0
    else (
      char_length(btrim(specification->>'requirements')) between 10 and 3000
      and char_length(btrim(specification->>'expectedFunctionality')) between 5 and 3000
      and jsonb_typeof(specification->'briefDetails') = 'object'
      and jsonb_typeof(specification#>'{briefDetails,contactName}') = 'string'
      and char_length(btrim(specification#>>'{briefDetails,contactName}')) between 2 and 100
      and jsonb_typeof(specification#>'{briefDetails,guidance}') = 'boolean'
      and specification#>>'{briefDetails,projectPurpose}' in ('Academic','Personal','Research','Competition','Business','Other')
      and specification#>>'{briefDetails,timelineChoice}' in ('flexible','two-weeks','one-month','specific-date','not-sure')
      and length(coalesce(specification#>>'{briefDetails,contactPhone}','')) <= 25
      and coalesce(specification#>>'{briefDetails,contactPhone}','') ~ '^([+]?[0-9][0-9 ()-]{5,23})?$'
      and length(coalesce(specification#>>'{briefDetails,referenceUrl}','')) <= 500
      and coalesce(specification#>>'{briefDetails,referenceUrl}','') ~* '^(https?://[^/@[:space:]]+([/?#][^[:space:]]*)?)?$'
      and case when specification#>>'{briefDetails,timelineChoice}' = 'specific-date' then
        case when specification->>'targetDeliveryDate' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          then to_char(to_date(specification->>'targetDeliveryDate','YYYY-MM-DD'),'YYYY-MM-DD') = specification->>'targetDeliveryDate'
          else false end
        else specification->>'targetDeliveryDate' is null
      end
    ) is true
  end
) is true) not valid;
