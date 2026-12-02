import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  disciplines,
  docTopics,
  guideTopics,
  helpTopicLabel,
  helpTopics,
  idPattern,
  kindLabel,
  knowledgeHref,
  readDocTopic,
  readGuideTopic,
  readHelpTopic,
  slugPattern,
} from "./model";
import { estimateReadingMinutes } from "./reading-time";
import type {
  Discipline,
  DocTopic,
  GuideTopic,
  HelpTopic,
  KnowledgeEntry,
  KnowledgeFilters,
  ResourceKind,
  ResourceSummary,
} from "./model";

const fields =
  "id,slug,kind,discipline,help_topic,guide_topic,doc_topic,title,summary,body,published,updated_at";
const preview =
  import.meta.env.DEV && ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const unavailableSchema = (code: string) => ["PGRST202", "PGRST205", "42P01"].includes(code);
const pageSize = 12;
export const popularResourceCount = 3;
const popularPriority = [
  { kind: "guide", slug: "choose-an-engineering-project", category: "Buying guide" },
  { kind: "help", slug: "accessing-project-files", category: "Orders & downloads" },
  { kind: "doc", slug: "hardware-setup-checklist", category: "Documentation" },
] as const;

type PopularResourceRow = Pick<
  KnowledgeEntry,
  "id" | "kind" | "slug" | "title" | "summary" | "body" | "published"
>;
type PopularResource = Omit<PopularResourceRow, "body"> & {
  href: string;
  category: string;
  readingMinutes: number | null;
};
let pendingPopular: Promise<PopularResource[]> | undefined;
async function previewEntries(signal?: AbortSignal) {
  if (import.meta.env.DEV) {
    const response = await fetch(import.meta.env.BASE_URL + "src/resources/starter-content.json", {
      signal,
    });
    if (!response.ok) throw new Error("Unable to load the local resource preview.");
    return (await response.json()) as Array<
      ResourceSummary & {
        body: string;
        help_topic?: HelpTopic;
        guide_topic?: GuideTopic;
        doc_topic?: DocTopic;
      }
    >;
  }
  throw new Error("Resources are temporarily unavailable.");
}

function knowledgeSearchError(code: string) {
  return new Error(
    code === "PT429"
      ? "Please wait a minute before searching again."
      : "Resources are temporarily unavailable.",
  );
}

const slugGuideTopicFallback: Record<string, GuideTopic> = {
  "choose-an-engineering-project": "choosing",
  "understanding-pro-elite-ultimate-editions": "choosing",
  "check-requirements-before-buying": "choosing",
  "digital-files-or-hardware-kit": "buying",
  "how-custom-modifications-work": "buying",
  "downloading-your-project-files": "files",
  "sensor-integration": "getting-started",
  "development-environment": "getting-started",
  "integrate-a-hybrid-build": "getting-started",
  "esp32-first-flash-setup": "getting-started",
  "troubleshooting-power-and-serial-checks": "troubleshooting",
  "troubleshooting-build-and-upload-errors": "troubleshooting",
};

export function resolveGuideTopic(
  slug: string,
  guideTopic?: string | null,
  discipline?: Discipline | null,
): GuideTopic {
  const parsed = readGuideTopic(guideTopic ?? null);
  if (parsed) return parsed;
  if (Object.prototype.hasOwnProperty.call(slugGuideTopicFallback, slug)) {
    return slugGuideTopicFallback[slug]!;
  }
  return discipline ? "getting-started" : "choosing";
}

const slugDocTopicFallback: Record<string, DocTopic> = {
  "before-you-begin": "getting-started",
  "understanding-project-files": "getting-started",
  "hardware-setup-checklist": "hardware-setup",
  "esp32-hardware-setup": "hardware-setup",
  "software-configuration": "software-environment",
  "arduino-ide-and-toolchain-setup": "software-environment",
  "software-dependencies-and-versions": "software-environment",
  "system-commissioning": "hybrid-integration",
  "project-file-structure-and-formats": "files-formats",
  "common-flashing-and-connection-issues": "troubleshooting",
};

export function resolveDocTopic(
  slug: string,
  docTopic?: string | null,
  discipline?: Discipline | null,
): DocTopic {
  const parsed = readDocTopic(docTopic ?? null);
  if (parsed) return parsed;
  if (Object.prototype.hasOwnProperty.call(slugDocTopicFallback, slug)) {
    return slugDocTopicFallback[slug]!;
  }
  if (discipline === "hardware") return "hardware-setup";
  if (discipline === "software") return "software-environment";
  if (discipline === "hybrid") return "hybrid-integration";
  return "getting-started";
}

export async function searchKnowledge(filters: KnowledgeFilters, signal?: AbortSignal) {
  let entries: ResourceSummary[] | undefined;
  let local = false;
  if (isSupabaseConfigured() || !preview) {
    const rpcPayload: Record<string, unknown> = {
      term: filters.term,
      entry_kind: filters.kind,
      entry_discipline: filters.discipline,
      page_number: filters.page,
      entry_topic: filters.helpTopic,
    };
    if (filters.guideTopic) rpcPayload.entry_guide_topic = filters.guideTopic;
    if (filters.docTopic) rpcPayload.entry_doc_topic = filters.docTopic;
    let request = getSupabaseClient().rpc("search_knowledge", rpcPayload);
    let result = await (signal ? request.abortSignal(signal) : request);
    signal?.throwIfAborted();
    if (result.error?.code === "PGRST202" && (filters.guideTopic || filters.docTopic)) {
      delete rpcPayload.entry_guide_topic;
      delete rpcPayload.entry_doc_topic;
      request = getSupabaseClient().rpc("search_knowledge", rpcPayload);
      result = await (signal ? request.abortSignal(signal) : request);
      signal?.throwIfAborted();
      if (!result.error && Array.isArray(result.data)) {
        result.data = (result.data as ResourceSummary[]).filter((entry) => {
          if (filters.guideTopic) {
            return resolveGuideTopic(entry.slug, null, entry.discipline) === filters.guideTopic;
          }
          if (filters.docTopic) {
            return resolveDocTopic(entry.slug, null, entry.discipline) === filters.docTopic;
          }
          return true;
        });
      }
    }
    if (result.error && (!preview || !unavailableSchema(result.error.code))) {
      throw knowledgeSearchError(result.error.code);
    }
    if (!result.error && !Array.isArray(result.data)) throw new Error("Invalid search results.");
    entries = Array.isArray(result.data) ? (result.data as ResourceSummary[]) : undefined;
  }
  if (!entries) {
    local = true;
    const words = filters.term.toLowerCase().match(/[a-z0-9]+/g) ?? [];
    const offset = (filters.page - 1) * pageSize;
    entries = (await previewEntries(signal))
      .filter((entry) => {
        const text = [entry.title, entry.summary, entry.body, entry.discipline]
          .join(" ")
          .toLowerCase();
        const guideTopic =
          entry.kind === "guide"
            ? resolveGuideTopic(entry.slug, entry.guide_topic, entry.discipline)
            : null;
        const docTopic =
          entry.kind === "doc"
            ? resolveDocTopic(entry.slug, entry.doc_topic, entry.discipline)
            : null;
        return (
          (!filters.kind || entry.kind === filters.kind) &&
          (!filters.discipline || entry.discipline === filters.discipline) &&
          (!filters.helpTopic || entry.help_topic === filters.helpTopic) &&
          (!filters.guideTopic || guideTopic === filters.guideTopic) &&
          (!filters.docTopic || docTopic === filters.docTopic) &&
          words.every((word) => text.includes(word))
        );
      })
      .slice(offset, offset + pageSize + 1);
  }
  return {
    entries: entries.slice(0, pageSize),
    more: entries.length > pageSize && filters.page < 100,
    local,
  };
}

export type GuideCatalogEntry = ResourceSummary & {
  id: string;
  topic: GuideTopic;
  readingMinutes: number | null;
};

export type GuideCatalog = {
  entries: GuideCatalogEntry[];
  spotlight: GuideCatalogEntry | null;
  topicCounts: Record<GuideTopic, number>;
  totalCount: number;
  local: boolean;
};

export type DocCatalogEntry = ResourceSummary & {
  id: string;
  topic: DocTopic;
  readingMinutes: number | null;
};

export type DocCatalog = {
  entries: DocCatalogEntry[];
  essentials: DocCatalogEntry[];
  topicCounts: Record<DocTopic, number>;
  totalCount: number;
  local: boolean;
};

export type HelpCatalogEntry = ResourceSummary & {
  id: string;
  body: string;
  topic: HelpTopic;
  readingMinutes: number | null;
};

export type HelpCatalog = {
  entries: HelpCatalogEntry[];
  topicCounts: Record<HelpTopic, number>;
  totalCount: number;
  local: boolean;
};

type CatalogRow = Pick<
  KnowledgeEntry,
  "id" | "slug" | "kind" | "discipline" | "title" | "summary" | "body" | "published"
> & {
  guide_topic?: string | null;
  doc_topic?: string | null;
  help_topic?: string | null;
};

const slugHelpTopicFallback: Record<string, HelpTopic> = {
  "accessing-project-files": "files",
  "troubleshoot-a-download": "files",
  "what-a-package-includes": "purchases",
  "delivery-and-tracking": "delivery",
  "request-a-project-change": "changes",
  "contact-technical-support": "technical",
  "recover-account-access": "account",
};

const curatedHelpOrder = [
  "accessing-project-files",
  "delivery-and-tracking",
  "what-a-package-includes",
  "request-a-project-change",
  "troubleshoot-a-download",
  "contact-technical-support",
  "recover-account-access",
] as const;

export function resolveHelpTopic(slug: string, helpTopic?: string | null): HelpTopic {
  const parsed = readHelpTopic(helpTopic ?? null);
  if (parsed) return parsed;
  if (Object.prototype.hasOwnProperty.call(slugHelpTopicFallback, slug)) {
    return slugHelpTopicFallback[slug]!;
  }
  return "purchases";
}

async function loadPublishedCatalogRows(
  kind: ResourceKind,
  topicColumn: "guide_topic" | "doc_topic" | "help_topic",
  errorMessage: string,
  signal?: AbortSignal,
): Promise<{ rows: CatalogRow[]; local: boolean }> {
  let rows: CatalogRow[] | undefined;
  let local = false;

  if (isSupabaseConfigured() || !preview) {
    const query = getSupabaseClient()
      .from("knowledge_entries")
      .select(`id,slug,kind,discipline,${topicColumn},title,summary,body,published`)
      .eq("published", true)
      .eq("kind", kind)
      .order("updated_at", { ascending: false })
      .order("id", { ascending: true });
    let result = await (signal ? query.abortSignal(signal) : query).returns<CatalogRow[]>();
    signal?.throwIfAborted();
    if (result.error && ["42703", "PGRST204"].includes(result.error.code)) {
      const legacyQuery = getSupabaseClient()
        .from("knowledge_entries")
        .select("id,slug,kind,discipline,title,summary,body,published")
        .eq("published", true)
        .eq("kind", kind)
        .order("updated_at", { ascending: false })
        .order("id", { ascending: true });
      result = await (signal ? legacyQuery.abortSignal(signal) : legacyQuery).returns<
        CatalogRow[]
      >();
      signal?.throwIfAborted();
    }
    if (!result.error && Array.isArray(result.data)) {
      rows = result.data.filter(
        (row) =>
          row.published !== false &&
          row.kind === kind &&
          typeof row.slug === "string" &&
          row.slug.length <= 80 &&
          slugPattern.test(row.slug),
      );
    } else if (result.error && (!preview || !unavailableSchema(result.error.code))) {
      throw new Error(errorMessage);
    }
  }

  if (!rows) {
    local = true;
    const entries = await previewEntries(signal);
    rows = entries
      .filter((entry) => entry.kind === kind)
      .map((entry) => ({
        ...entry,
        id: entry.slug,
        published: true,
      }));
  }

  return { rows, local };
}

export async function loadGuideCatalog(signal?: AbortSignal): Promise<GuideCatalog> {
  const { rows, local } = await loadPublishedCatalogRows(
    "guide",
    "guide_topic",
    "Project guides are temporarily unavailable.",
    signal,
  );

  const catalogEntries: GuideCatalogEntry[] = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    kind: "guide",
    discipline: row.discipline ?? null,
    title: row.title,
    summary: row.summary,
    topic: resolveGuideTopic(row.slug, row.guide_topic, row.discipline),
    readingMinutes: estimateReadingMinutes(row.body),
  }));

  const topicCounts: Record<GuideTopic, number> = {
    choosing: 0,
    buying: 0,
    files: 0,
    "getting-started": 0,
    troubleshooting: 0,
  };
  for (const topic of guideTopics) {
    topicCounts[topic] = catalogEntries.filter((entry) => entry.topic === topic).length;
  }

  const spotlight =
    catalogEntries.find((entry) => entry.slug === "choose-an-engineering-project") ??
    catalogEntries.find((entry) => entry.topic === "choosing") ??
    catalogEntries[0] ??
    null;

  return {
    entries: catalogEntries,
    spotlight,
    topicCounts,
    totalCount: catalogEntries.length,
    local,
  };
}

export async function loadDocCatalog(signal?: AbortSignal): Promise<DocCatalog> {
  const { rows, local } = await loadPublishedCatalogRows(
    "doc",
    "doc_topic",
    "Documentation is temporarily unavailable.",
    signal,
  );

  const catalogEntries: DocCatalogEntry[] = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    kind: "doc",
    discipline: row.discipline ?? null,
    title: row.title,
    summary: row.summary,
    topic: resolveDocTopic(row.slug, row.doc_topic, row.discipline),
    readingMinutes: estimateReadingMinutes(row.body),
  }));

  const topicCounts: Record<DocTopic, number> = {
    "getting-started": 0,
    "hardware-setup": 0,
    "software-environment": 0,
    "hybrid-integration": 0,
    "files-formats": 0,
    troubleshooting: 0,
  };
  for (const topic of docTopics) {
    topicCounts[topic] = catalogEntries.filter((entry) => entry.topic === topic).length;
  }

  const essentialSlugs = ["before-you-begin", "understanding-project-files"];
  const essentials = essentialSlugs.flatMap((slug) => {
    const match = catalogEntries.find((entry) => entry.slug === slug);
    return match ? [match] : [];
  });

  return {
    entries: catalogEntries,
    essentials,
    topicCounts,
    totalCount: catalogEntries.length,
    local,
  };
}

export async function loadHelpCatalog(signal?: AbortSignal): Promise<HelpCatalog> {
  const { rows, local } = await loadPublishedCatalogRows(
    "help",
    "help_topic",
    "Help articles are temporarily unavailable.",
    signal,
  );

  const catalogEntries: HelpCatalogEntry[] = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    kind: "help",
    discipline: row.discipline ?? null,
    title: row.title,
    summary: row.summary,
    body: row.body,
    topic: resolveHelpTopic(row.slug, row.help_topic),
    readingMinutes: estimateReadingMinutes(row.body),
  }));

  catalogEntries.sort((a, b) => {
    const aIdx = curatedHelpOrder.indexOf(a.slug as (typeof curatedHelpOrder)[number]);
    const bIdx = curatedHelpOrder.indexOf(b.slug as (typeof curatedHelpOrder)[number]);
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;
    return 0;
  });

  const topicCounts: Record<HelpTopic, number> = {
    purchases: 0,
    files: 0,
    delivery: 0,
    changes: 0,
    technical: 0,
    account: 0,
  };
  for (const topic of helpTopics) {
    topicCounts[topic] = catalogEntries.filter((entry) => entry.topic === topic).length;
  }

  return {
    entries: catalogEntries,
    topicCounts,
    totalCount: catalogEntries.length,
    local,
  };
}

export async function suggestKnowledge(filters: KnowledgeFilters, signal: AbortSignal) {
  if (!isSupabaseConfigured()) throw knowledgeSearchError("");
  const result = await getSupabaseClient()
    .rpc("suggest_knowledge", {
      term: filters.term,
      entry_kind: filters.kind,
      entry_discipline: filters.discipline,
      entry_topic: filters.helpTopic,
    })
    .abortSignal(signal);
  signal.throwIfAborted();

  // Sites with the earlier schema can still suggest whole-term published matches.
  if (result.error?.code === "PGRST202") {
    const fallback = await searchKnowledge({ ...filters, page: 1 }, signal);
    return fallback.local ? [] : fallback.entries.slice(0, 6);
  }
  if (result.error || !Array.isArray(result.data))
    throw knowledgeSearchError(result.error?.code ?? "");
  return (result.data as ResourceSummary[]).slice(0, 6);
}

function selectPopularResources() {
  return getSupabaseClient()
    .from("knowledge_entries")
    .select("id,kind,slug,title,summary,body,published")
    .eq("published", true)
    .order("updated_at", { ascending: false })
    .order("id", { ascending: true });
}

async function queryPopularResources(): Promise<PopularResource[]> {
  const editorialFilter = popularPriority
    .map(({ kind, slug }) => `and(kind.eq.${kind},slug.eq.${slug})`)
    .join(",");
  const preferred = await selectPopularResources()
    .or(editorialFilter)
    .limit(popularResourceCount)
    .returns<PopularResourceRow[]>();
  const candidates = publishedResourceRows(preferred);
  const ordered = popularPriority.flatMap(({ kind, slug }) => {
    const row = candidates.find((entry) => entry.kind === kind && entry.slug === slug);
    return row ? [row] : [];
  });

  if (ordered.length < popularResourceCount) {
    const recent = selectPopularResources().limit(popularResourceCount - ordered.length);
    if (ordered.length) recent.not("id", "in", "(" + ordered.map(({ id }) => id).join(",") + ")");
    ordered.push(...publishedResourceRows(await recent.returns<PopularResourceRow[]>()));
  }

  return ordered.slice(0, popularResourceCount).map(({ body, ...entry }) => {
    const curated = popularPriority.find(
      ({ kind, slug }) => kind === entry.kind && slug === entry.slug,
    );
    return {
      ...entry,
      href: knowledgeHref(entry),
      category: curated?.category ?? kindLabel[entry.kind],
      readingMinutes: estimateReadingMinutes(body),
    };
  });
}

function publishedResourceRows(result: { data: PopularResourceRow[] | null; error: unknown }) {
  if (result.error || !Array.isArray(result.data))
    throw new Error("Popular resources are temporarily unavailable.");
  return result.data.filter(
    (entry) =>
      entry.published === true &&
      idPattern.test(entry.id) &&
      Object.prototype.hasOwnProperty.call(kindLabel, entry.kind) &&
      typeof entry.slug === "string" &&
      entry.slug.length <= 80 &&
      slugPattern.test(entry.slug),
  );
}

export function loadPopularResources() {
  // Share concurrent mounts and revalidate publication when the hub opens again.
  pendingPopular ??= queryPopularResources().finally(() => {
    pendingPopular = undefined;
  });
  return pendingPopular;
}

const featuredGuideSlugs = [
  "sensor-integration",
  "development-environment",
  "integrate-a-hybrid-build",
] as const;

type FeaturedGuideRow = Pick<
  KnowledgeEntry,
  "slug" | "title" | "summary" | "body" | "published"
> & {
  kind: "guide";
  discipline: Discipline;
};

export async function loadFeaturedGuides(signal: AbortSignal) {
  const result = await getSupabaseClient()
    .from("knowledge_entries")
    .select("slug,kind,discipline,title,summary,body,published")
    .eq("published", true)
    .eq("kind", "guide")
    .in("slug", featuredGuideSlugs)
    .in("discipline", disciplines)
    .limit(featuredGuideSlugs.length)
    .abortSignal(signal)
    .returns<FeaturedGuideRow[]>();
  if (result.error || !Array.isArray(result.data))
    throw new Error("Featured guides are temporarily unavailable.");
  const entries = result.data;
  return featuredGuideSlugs.flatMap((slug) => {
    const entry = entries.find(
      (row) =>
        row.slug === slug &&
        row.kind === "guide" &&
        row.published === true &&
        disciplines.includes(row.discipline),
    );
    if (!entry) return [];
    return [
      {
        slug: entry.slug,
        title: entry.title,
        summary: entry.summary,
        discipline: entry.discipline,
        href: knowledgeHref(entry),
        readingMinutes: estimateReadingMinutes(entry.body),
      },
    ];
  });
}

export type PublishedFaq = Pick<KnowledgeEntry, "slug" | "kind" | "title" | "body"> & {
  help_topic: HelpTopic;
};

export async function loadPublishedFaqs(topic: HelpTopic | null, signal: AbortSignal) {
  const result = await getSupabaseClient()
    .from("knowledge_entries")
    .select("slug,kind,title,body,help_topic")
    .eq("published", true)
    .eq("kind", "help")
    .in("help_topic", topic ? [topic] : Object.keys(helpTopicLabel))
    .order("updated_at", { ascending: false })
    .order("id", { ascending: true })
    .limit(12)
    .abortSignal(signal)
    .returns<PublishedFaq[]>();
  if (result.error || !Array.isArray(result.data))
    throw new Error("Frequently asked questions are temporarily unavailable.");
  return result.data;
}

export function loadKnowledge(kind: ResourceKind, slug: string) {
  return async () => {
    if (isSupabaseConfigured() || !preview) {
      let result = await getSupabaseClient()
        .from("knowledge_entries")
        .select(fields)
        .eq("kind", kind)
        .eq("slug", slug)
        .eq("published", true)
        .maybeSingle<KnowledgeEntry>();
      if (result.error && ["42703", "PGRST204"].includes(result.error.code)) {
        result = await getSupabaseClient()
          .from("knowledge_entries")
          .select("id,slug,kind,discipline,help_topic,title,summary,body,published,updated_at")
          .eq("kind", kind)
          .eq("slug", slug)
          .eq("published", true)
          .maybeSingle<KnowledgeEntry>();
      }
      if (!result.error) return { entry: result.data, local: false };
      if (!preview || !unavailableSchema(result.error.code))
        throw new Error("Unable to load this resource.");
    }
    const row = (await previewEntries()).find(
      (entry) => entry.kind === kind && entry.slug === slug,
    );
    const entry = row
      ? {
          ...row,
          help_topic: row.help_topic ?? null,
          guide_topic: row.guide_topic ?? null,
          doc_topic: row.doc_topic ?? null,
          id: "",
          published: true,
          updated_at: "",
        }
      : null;
    return { entry, local: true };
  };
}

export type ResourceFile = { id: string; file_name: string };
export async function loadKnowledgeFiles(id: string) {
  const result = await getSupabaseClient()
    .from("knowledge_files")
    .select("id,file_name")
    .eq("entry_id", id)
    .order("file_name")
    .returns<ResourceFile[]>();
  if (result.error) throw new Error("Unable to load project files.");
  return result.data;
}

export async function downloadResourceFile(
  operation: "download-doc" | "download-support",
  target: string,
) {
  const result = await getSupabaseClient().functions.invoke<{ url: string }>("resource-files", {
    body: { operation, target },
  });
  if (result.error || !result.data?.url) throw new Error("Could not open this file.");
  const url = new URL(result.data.url);
  if (
    url.protocol !== "https:" &&
    !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))
  ) {
    throw new Error("Could not open this file.");
  }
  window.location.assign(url.href);
}

export async function uploadResourceFile(
  operation: "upload-doc" | "upload-support",
  target: string,
  file: File,
  project?: string,
) {
  const body = new FormData();
  body.set("operation", operation);
  body.set("target", target);
  body.set("file", file);
  if (project) body.set("project", project);
  const result = await getSupabaseClient().functions.invoke("resource-files", { body });
  if (result.error)
    throw new Error("Could not attach this file. Try again with a supported file up to 5 MB.");
}

export async function loadResourceRoles(owner: string) {
  const db = getSupabaseClient();
  const [admin, staff] = await Promise.all([
    db.rpc("is_admin"),
    db
      .from("support_staff")
      .select("active")
      .eq("user_id", owner)
      .maybeSingle<{ active: boolean }>(),
  ]);
  if (admin.error || staff.error) throw new Error("Could not verify permissions.");
  return { admin: admin.data === true, staff: staff.data?.active === true };
}

export async function loadEditorialEntries() {
  const result = await getSupabaseClient()
    .from("knowledge_entries")
    .select(fields)
    .order("updated_at", { ascending: false })
    .limit(100)
    .returns<KnowledgeEntry[]>();
  if (result.error) throw new Error("Unable to load the editorial library.");
  return result.data;
}

export async function saveKnowledge(
  id: string | null,
  entry: Omit<KnowledgeEntry, "id" | "updated_at">,
) {
  const table = getSupabaseClient().from("knowledge_entries");
  const query = id ? table.update(entry).eq("id", id) : table.insert(entry);
  const result = await query.select(fields).single<KnowledgeEntry>();
  if (result.error)
    throw new Error("Could not save the entry. Check its details and use a unique slug.");
  return result.data;
}
