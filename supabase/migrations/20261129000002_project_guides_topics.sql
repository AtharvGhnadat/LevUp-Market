-- Add structured topics for Project Guides, keep caller RLS intact, and seed initial guides.
alter table public.knowledge_entries
  add column if not exists guide_topic text;

alter table public.knowledge_entries
  drop constraint if exists knowledge_entries_guide_topic_check,
  add constraint knowledge_entries_guide_topic_check check (
    guide_topic is null or (kind = 'guide' and guide_topic in (
      'choosing', 'buying', 'files', 'getting-started', 'troubleshooting'
    ))
  );

create index if not exists knowledge_guide_topics
  on public.knowledge_entries (guide_topic)
  where published and kind = 'guide';

grant insert (guide_topic), update (guide_topic)
  on public.knowledge_entries to authenticated;

drop function if exists public.search_knowledge(text, text, text, integer, text);
create function public.search_knowledge(
  term text default '',
  entry_kind text default null,
  entry_discipline text default null,
  page_number integer default 1,
  entry_topic text default null,
  entry_guide_topic text default null
)
returns table (slug text, kind text, discipline text, title text, summary text)
language plpgsql security invoker set search_path = '' as $$
declare keywords tsquery;
begin
  if term is null or length(term) > 120 or page_number is null or page_number not between 1 and 100
    or (entry_kind is not null and entry_kind not in ('guide', 'doc', 'help'))
    or (entry_discipline is not null and entry_discipline not in ('hardware', 'software', 'hybrid'))
    or (entry_topic is not null and entry_topic not in ('purchases', 'files', 'delivery', 'changes', 'account', 'technical'))
    or (entry_guide_topic is not null and entry_guide_topic not in ('choosing', 'buying', 'files', 'getting-started', 'troubleshooting')) then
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
      and (btrim(term) = '' or e.search_vector @@ keywords)
    order by ts_rank(e.search_vector, keywords) desc, e.updated_at desc, e.id
    limit 13 offset (page_number - 1) * 12;
end;
$$;
revoke all on function public.search_knowledge(text, text, text, integer, text, text) from public;
grant execute on function public.search_knowledge(text, text, text, integer, text, text) to anon, authenticated;

update public.knowledge_entries
set guide_topic = case slug
  when 'choose-an-engineering-project' then 'choosing'
  when 'sensor-integration' then 'getting-started'
  when 'development-environment' then 'getting-started'
  when 'integrate-a-hybrid-build' then 'getting-started'
  else guide_topic
end
where kind = 'guide' and guide_topic is null;

insert into public.knowledge_entries (slug, kind, discipline, guide_topic, title, summary, body, published)
select slug, 'guide', discipline, guide_topic, title, summary, body, true
from jsonb_to_recordset($levup_guides$
[
  {
    "slug": "understanding-pro-elite-ultimate-editions",
    "discipline": null,
    "guide_topic": "choosing",
    "title": "Understanding Pro, Elite and Ultimate editions",
    "summary": "Compare deliverables, documentation depth, hardware kit availability, and support across editions.",
    "body": "Every LevUp catalog project is structured around up to three clear editions: Pro, Elite, and Ultimate. Availability depends on the specific build, so always check the edition selector on the project detail page before adding to your cart.\n\nPro edition is built for self-directed makers and teams who mainly need complete verified source code, circuit schematics, bill of materials, and core setup documentation via digital download.\n\nElite edition adds deeper implementation guidance, component selection notes, customization references, and optional hardware kit pairing where listed.\n\nUltimate edition is designed for teams needing a ready-to-demonstrate engineering workflow with complete walkthrough notes, priority technical onboarding, and bundled tested hardware when selected."
  },
  {
    "slug": "check-requirements-before-buying",
    "discipline": null,
    "guide_topic": "choosing",
    "title": "Check requirements before buying",
    "summary": "Verify host OS, IDE versions, power supplies, and hardware tools before starting a project.",
    "body": "Open the Technical Specifications and Before You Buy sections on any project page prior to ordering. Confirm the target microcontroller or runtime (for example ESP32 via Arduino IDE 2.x or PlatformIO, Python 3.11+, or Node.js) matches what you can run locally.\n\nFor hardware and hybrid systems, check whether an external bench power supply, USB-to-UART cable, multimeter, or sensors are needed separately when ordering a digital-only edition.\n\nReading the exclusions list early avoids surprises around field mounting hardware, cloud subscriptions, or custom enclosures that fall outside the standard package."
  },
  {
    "slug": "digital-files-or-hardware-kit",
    "discipline": null,
    "guide_topic": "buying",
    "title": "Digital files or hardware kit?",
    "summary": "Understand the difference between instant digital deliverables and tested hardware kit dispatch.",
    "body": "Package edition and delivery method serve two distinct purposes on LevUp Projects. Your edition determines the software assets, documentation depth, and support scope, whereas the delivery method controls how you receive the build.\n\nChoose Digital deliverables when you already own components or intend to source parts locally. Immediately after payment verification, encrypted short-lived download links for firmware, schematics, BOM CSVs, and setup PDFs unlock inside My Projects.\n\nChoose a Tested hardware kit when the project offers physical fulfillment and you want pre-verified modules packed for courier dispatch alongside digital source deliverables."
  },
  {
    "slug": "how-custom-modifications-work",
    "discipline": null,
    "guide_topic": "buying",
    "title": "How custom modifications work",
    "summary": "See how custom project requests are scoped, quoted, built, and delivered cleanly.",
    "body": "When an existing catalog project is close to your goal but requires a different sensor interface, telemetry protocol, power envelope, or enclosure change, open Request Customization directly from that project page or start a new custom project brief.\n\nInclude three specifics in your request: target hardware or runtime constraints, measurable demo criteria, and your submission or field milestone date. Our engineering team reviews feasibility first and records scoped milestone terms before development begins.\n\nThroughout review and handoff, status updates and engineering messages stay organized in your customer workspace so nothing is lost over scattered chat threads."
  },
  {
    "slug": "downloading-your-project-files",
    "discipline": "software",
    "guide_topic": "files",
    "title": "Downloading your project files",
    "summary": "Access authorized source archives, schematics, and documentation cleanly after purchase.",
    "body": "After checkout completes, sign in with the purchasing account and navigate to Account -> My Projects. Each line item lists your purchased package snapshot together with its authorized file manifest.\n\nFor security, technical assets live in private storage buckets and generate short-lived signed links on request. If a download tab stays open and expires, refresh the project deliverable list to mint a clean link.\n\nExtract the archive cleanly into a path without spaces before opening PlatformIO or Arduino IDE, and verify file integrity against the included manifest README."
  },
  {
    "slug": "esp32-first-flash-setup",
    "discipline": "hardware",
    "guide_topic": "getting-started",
    "title": "Set up and flash an ESP32 project",
    "summary": "Install USB-UART drivers, board packages, and flash your first telemetry firmware reliably.",
    "body": "Before connecting your ESP32 board, install the CP2102 or CH340 USB-to-serial driver required by your operating system so the board appears as a valid COM or /dev/ttyUSB port.\n\nOpen Arduino IDE 2.x (with the Espressif esp32 board manager index installed) or PlatformIO using the supplied platformio.ini configuration. Close any external serial monitors so the COM port is not locked during upload.\n\nHold the BOOT button briefly if the board waits on Connecting..., confirm the baud rate at 115200 bps in Serial Monitor after flashing, and verify initial boot diagnostics before connecting external peripherals."
  },
  {
    "slug": "troubleshooting-power-and-serial-checks",
    "discipline": "hardware",
    "guide_topic": "troubleshooting",
    "title": "Power rails and serial monitor diagnostics",
    "summary": "Isolate brownout resets, floating ground references, and baud rate mismatches safely.",
    "body": "Unexpected ESP32 reboots when actuating relays, Wi-Fi bursts, or motors almost always trace back to brownout detectors triggered by weak USB cables or shared 5V current limits. Measure the 3.3V and 5V rails under load with a multimeter.\n\nVerify common ground (GND) continuity between your microcontroller, external breakout boards, and driver modules before replacing connected modules. Never drive 5V-only logic pins directly into 3.3V inputs without level shifting.\n\nIf the serial console outputs garbled characters, reset the monitor baud rate to match Serial.begin(...) in firmware (usually 115200 baud) and press the hardware EN/RESET button once to observe the bootloader banner cleanly."
  },
  {
    "slug": "troubleshooting-build-and-upload-errors",
    "discipline": "hybrid",
    "guide_topic": "troubleshooting",
    "title": "Resolve library, driver and upload failures",
    "summary": "Fix mismatched library versions, missing environment variables, and failed firmware uploads.",
    "body": "Compilation errors usually stem from globally installed library versions drifting from the project lockfile or library specification. Build with the pinned library versions listed in platformio.ini or the project README.\n\nFor hybrid dashboards and Python/Node host bridges, confirm your local .env configuration file matches .env.example and verify firewall permissions allow local HTTP/MQTT ports on your LAN.\n\nIf a hardware kit exhibits persistent pin faults or missing files within your support window, capture your serial output and compiler log and open a ticket in Support referencing your order ID."
  }
]
$levup_guides$::jsonb) as g(slug text, discipline text, guide_topic text, title text, summary text, body text)
on conflict (kind, slug) do update
set guide_topic = excluded.guide_topic,
    title = excluded.title,
    summary = excluded.summary,
    body = excluded.body,
    published = true;
