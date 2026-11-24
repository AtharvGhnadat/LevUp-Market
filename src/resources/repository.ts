import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import type {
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
const showcaseCache = "levup-resources-highlights-v1";
async function previewEntries() {
  if (import.meta.env.DEV) {
    const response = await fetch(import.meta.env.BASE_URL + "src/resources/starter-content.json");
    if (!response.ok) throw new Error("Unable to load the local resource preview.");
    return (await response.json()) as Array<
      ResourceSummary & { body: string; help_topic?: HelpTopic }
    >;
  }
  throw new Error("Resources are temporarily unavailable.");
}

export async function searchKnowledge(filters: KnowledgeFilters) {
  let entries: ResourceSummary[] | undefined;
  let local = false;
  if (isSupabaseConfigured() || !preview) {
    const result = await getSupabaseClient().rpc("search_knowledge", {
      term: filters.term,
      entry_kind: filters.kind,
      entry_discipline: filters.discipline,
      page_number: filters.page,
      entry_topic: filters.helpTopic,
    });
    if (result.error && (!preview || !unavailableSchema(result.error.code))) {
      throw new Error(
        result.error.code === "PT429"
          ? "Please wait a minute before searching again."
          : "Resources are temporarily unavailable.",
      );
    }
    if (!result.error && !Array.isArray(result.data)) throw new Error("Invalid search results.");
    entries = Array.isArray(result.data) ? (result.data as ResourceSummary[]) : undefined;
  }
  if (!entries) {
    local = true;
    const words = filters.term.toLowerCase().match(/[a-z0-9]+/g) ?? [];
    const offset = (filters.page - 1) * pageSize;
    entries = (await previewEntries())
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

export function loadShowcase(slugs: string[]) {
  return async () => {
    if (isSupabaseConfigured() || !preview) {
      try {
        const cached = JSON.parse(sessionStorage.getItem(showcaseCache) ?? "null") as {
          expires: number;
          rows: ResourceSummary[];
        } | null;
        if (cached && cached.expires > Date.now() && Array.isArray(cached.rows)) return cached.rows;
      } catch {
        // Browser storage can be disabled. Continue with the live library.
      }
      const result = await getSupabaseClient()
        .from("knowledge_entries")
        .select("slug,kind,discipline,title,summary")
        .in("slug", slugs)
        .eq("published", true)
        .returns<ResourceSummary[]>();
      if (!result.error) {
        try {
          sessionStorage.setItem(
            showcaseCache,
            JSON.stringify({ expires: Date.now() + 30000, rows: result.data }),
          );
        } catch {
          // The live response is available without a cache.
        }
        return result.data;
      }
      if (!preview || !unavailableSchema(result.error.code))
        throw new Error("Unable to load highlighted resources.");
    }
    return (await previewEntries()).filter(({ slug }) => slugs.includes(slug));
  };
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
  try {
    sessionStorage.removeItem(showcaseCache);
  } catch {
    // The edit succeeded even when browser storage is unavailable.
  }
  return result.data;
}
