-- Add structured topics for Technical Documentation while keeping caller RLS and existing contracts intact.
alter table public.knowledge_entries
  add column if not exists doc_topic text;

alter table public.knowledge_entries
  drop constraint if exists knowledge_entries_doc_topic_check,
  add constraint knowledge_entries_doc_topic_check check (
    doc_topic is null or (kind = 'doc' and doc_topic in (
      'getting-started',
      'hardware-setup',
      'software-environment',
      'hybrid-integration',
      'files-formats',
      'troubleshooting'
    ))
  );

create index if not exists knowledge_doc_topics
  on public.knowledge_entries (doc_topic)
  where published and kind = 'doc';

grant insert (doc_topic), update (doc_topic)
  on public.knowledge_entries to authenticated;

drop function if exists public.search_knowledge(text, text, text, integer, text, text);
create function public.search_knowledge(
  term text default '',
  entry_kind text default null,
  entry_discipline text default null,
  page_number integer default 1,
  entry_topic text default null,
  entry_guide_topic text default null,
  entry_doc_topic text default null
)
returns table (slug text, kind text, discipline text, title text, summary text)
language plpgsql security invoker set search_path = '' as $$
declare keywords tsquery;
begin
  if term is null or length(term) > 120 or page_number is null or page_number not between 1 and 100
    or (entry_kind is not null and entry_kind not in ('guide', 'doc', 'help'))
    or (entry_discipline is not null and entry_discipline not in ('hardware', 'software', 'hybrid'))
    or (entry_topic is not null and entry_topic not in ('purchases', 'files', 'delivery', 'changes', 'account', 'technical'))
    or (entry_guide_topic is not null and entry_guide_topic not in ('choosing', 'buying', 'files', 'getting-started', 'troubleshooting'))
    or (entry_doc_topic is not null and entry_doc_topic not in (
      'getting-started', 'hardware-setup', 'software-environment', 'hybrid-integration', 'files-formats', 'troubleshooting'
    )) then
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
      and (entry_guide_topic is null or e.guide_topic = entry_guide_topic)
      and (entry_doc_topic is null or e.doc_topic = entry_doc_topic)
      and (btrim(term) = '' or e.search_vector @@ keywords)
    order by ts_rank(e.search_vector, keywords) desc, e.updated_at desc, e.id
    limit 13 offset (page_number - 1) * 12;
end;
$$;
revoke all on function public.search_knowledge(text, text, text, integer, text, text, text) from public;
grant execute on function public.search_knowledge(text, text, text, integer, text, text, text) to anon, authenticated;

update public.knowledge_entries
set doc_topic = case slug
  when 'hardware-setup-checklist' then 'hardware-setup'
  when 'software-configuration' then 'software-environment'
  when 'system-commissioning' then 'hybrid-integration'
  else doc_topic
end
where kind = 'doc' and doc_topic is null;

insert into public.knowledge_entries (slug, kind, discipline, doc_topic, title, summary, body, published)
select slug, 'doc', discipline, doc_topic, title, summary, body, true
from jsonb_to_recordset($levup_docs$
[
  {
    "slug": "before-you-begin",
    "discipline": null,
    "doc_topic": "getting-started",
    "title": "Before you begin",
    "summary": "Key requirements, compatibility, and quick preparation steps for a smooth setup.",
    "body": "Confirm the host operating system, runtime version, and USB-serial drivers required for your selected package before powering any hardware.\n\nIf you ordered a digital edition, review the bill of materials (bom.csv) first so you have matching voltage-level components, jumper wires, and a verified power supply on hand. Keep logic grounds common across controllers and external sensor boards.\n\nWork inside a directory path free of special characters or cloud-sync locks before building firmware or installing package dependencies."
  },
  {
    "slug": "understanding-project-files",
    "discipline": null,
    "doc_topic": "getting-started",
    "title": "Understanding project files",
    "summary": "Learn what's included in your project download, how files are organized, and how to use them.",
    "body": "Each verified purchase provisions authorized access inside Account -> My Projects according to the package snapshot (Pro, Elite, or Ultimate).\n\nProject archives follow a consistent engineering layout: README.md documents exact build steps and pin tables, /firmware or /src contains versioned application source code, /hardware holds wiring schematics, Gerbers, and bom.csv, and /docs contains calibration and verification walkthroughs.\n\nShort-lived signed download URLs are generated only for active customer entitlements so project assets remain protected."
  },
  {
    "slug": "esp32-hardware-setup",
    "discipline": "hardware",
    "doc_topic": "hardware-setup",
    "title": "ESP32 hardware setup",
    "summary": "Pinout, wiring guidelines, and recommended components for ESP32-based projects.",
    "body": "ESP32 GPIOs operate strictly at 3.3V logic levels. Never wire 5V signal outputs directly into digital inputs without a resistive divider or bidirectional logic level shifter.\n\nAvoid strapping pins (GPIO0, GPIO2, GPIO12, GPIO15) for heavy external pull-downs at boot, and reserve GPIO34-GPIO39 strictly as input-only channels. Check each schematic net label carefully before powering the 5V VIN or USB rail.\n\nWhen driving relays, servos, or actuators, power inductive loads from an isolated external 5V/12V supply sharing only a clean common GND reference with the microcontroller."
  },
  {
    "slug": "arduino-ide-and-toolchain-setup",
    "discipline": "software",
    "doc_topic": "software-environment",
    "title": "Arduino IDE and toolchain setup",
    "summary": "Install Arduino IDE, add ESP32 support, and configure the development toolchain.",
    "body": "Install Arduino IDE 2.x or PlatformIO Core (VS Code extension) matching the configuration documented in the project README.\n\nFor Arduino IDE, add the Espressif ESP32 board manager index URL under Preferences, install the pinned board core version, and select the matching Dev Module target together with its COM or /dev/ttyUSB port.\n\nFor PlatformIO builds, open the project root folder containing platformio.ini so dependencies and upload flags resolve automatically without touching global system libraries."
  },
  {
    "slug": "project-file-structure-and-formats",
    "discipline": "software",
    "doc_topic": "files-formats",
    "title": "Project file structure and formats",
    "summary": "Overview of the project folder layout, key files, and supported file formats.",
    "body": "All deliverable packages use open, standard engineering file formats: C/C++ (.ino, .cpp, .h) and Python (.py) source trees, PDF and editable CAD schematics, Gerber fabrication archives (.zip), CSV bills of materials (bom.csv), and STL/STEP mechanical enclosures where applicable.\n\nKeep environment secrets in local untracked .env files created from .env.example rather than modifying shared configuration constants directly."
  },
  {
    "slug": "software-dependencies-and-versions",
    "discipline": "software",
    "doc_topic": "software-environment",
    "title": "Software dependencies and versions",
    "summary": "Required libraries, recommended versions, and compatibility notes.",
    "body": "Pin third-party libraries strictly to the versions recorded in platformio.ini, package-lock.json, or requirements.txt.\n\nUpgrading core Wi-Fi, MQTT, JSON, or sensor driver libraries outside tested versions can introduce breaking struct changes or heap fragmentation. Verify builds against the clean lockfile before applying custom modifications."
  },
  {
    "slug": "common-flashing-and-connection-issues",
    "discipline": "hybrid",
    "doc_topic": "troubleshooting",
    "title": "Common flashing and connection issues",
    "summary": "Troubleshoot upload errors, board not detected, and common connection problems.",
    "body": "If the upload stalls on 'Connecting...' or reports port busy errors, close any open serial monitor windows, confirm CP2102 or CH340 USB-UART drivers are active, and hold the BOOT button briefly during connection handshake.\n\nFor brownout detector resets or Wi-Fi/MQTT disconnects, inspect 5V/3.3V rails under load with a multimeter, replace data-poor USB cables, and confirm local router SSID (2.4 GHz band) and broker host entries in your local config."
  }
]
$levup_docs$::jsonb) as d(slug text, discipline text, doc_topic text, title text, summary text, body text)
on conflict (kind, slug) do update
set doc_topic = excluded.doc_topic,
    title = excluded.title,
    summary = excluded.summary,
    body = excluded.body,
    published = true;
