import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  disciplines,
  helpTopicLabel,
  idPattern,
  kindLabel,
  knowledgeHref,
  slugPattern,
} from "./model";
import { estimateReadingMinutes } from "./reading-time";
import type {
  Discipline,
  HelpTopic,
  KnowledgeEntry,
  KnowledgeFilters,
  ResourceKind,
  ResourceSummary,
} from "./model";

const fields = "id,slug,kind,discipline,help_topic,title,summary,body,published,updated_at";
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
      ResourceSummary & { body: string; help_topic?: HelpTopic }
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

export async function searchKnowledge(filters: KnowledgeFilters, signal?: AbortSignal) {
  let entries: ResourceSummary[] | undefined;
  let local = false;
  if (isSupabaseConfigured() || !preview) {
    const request = getSupabaseClient().rpc("search_knowledge", {
      term: filters.term,
      entry_kind: filters.kind,
      entry_discipline: filters.discipline,
      page_number: filters.page,
      entry_topic: filters.helpTopic,
    });
    const result = await (signal ? request.abortSignal(signal) : request);
    signal?.throwIfAborted();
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
        return (
          (!filters.kind || entry.kind === filters.kind) &&
          (!filters.discipline || entry.discipline === filters.discipline) &&
          (!filters.helpTopic || entry.help_topic === filters.helpTopic) &&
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
      const result = await getSupabaseClient()
        .from("knowledge_entries")
        .select(fields)
        .eq("kind", kind)
        .eq("slug", slug)
        .eq("published", true)
        .maybeSingle<KnowledgeEntry>();
      if (!result.error) return { entry: result.data, local: false };
      if (!preview || !unavailableSchema(result.error.code))
        throw new Error("Unable to load this resource.");
    }
    const row = (await previewEntries()).find(
      (entry) => entry.kind === kind && entry.slug === slug,
    );
    const entry = row
      ? { ...row, help_topic: row.help_topic ?? null, id: "", published: true, updated_at: "" }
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
