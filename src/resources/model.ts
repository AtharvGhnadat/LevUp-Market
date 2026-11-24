export const kindRoutes = {
  guide: "/resources/guides",
  doc: "/resources/docs/projects",
  help: "/resources/help/articles",
} as const;
export const disciplines = ["hardware", "software", "hybrid"] as const;
export type Discipline = (typeof disciplines)[number];
export type ResourceKind = keyof typeof kindRoutes;
export const disciplineLabel = { hardware: "Hardware", software: "Software", hybrid: "Hybrid" };
export const kindLabel = { guide: "Guide", doc: "Documentation", help: "Help article" };
export const helpTopicLabel = {
  purchases: "Purchases",
  files: "File access",
  delivery: "Delivery",
  changes: "Project changes",
  account: "Account",
};
export type HelpTopic = keyof typeof helpTopicLabel;
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const idPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const ticketPath = "/account/support/tickets";
export const ticketDetailPattern = /^\/account\/support\/tickets\/([0-9a-f-]{36})$/i;
export const staffPaths = ["/admin/resources", "/admin/support"];
export type ResourceSummary = {
  slug: string;
  kind: ResourceKind;
  discipline: Discipline | null;
  title: string;
  summary: string;
};
export type KnowledgeEntry = ResourceSummary & {
  id: string;
  body: string;
  published: boolean;
  updated_at: string;
  help_topic: HelpTopic | null;
};
export type KnowledgeFilters = ReturnType<typeof readKnowledgeFilters>;

export function knowledgeHref(entry: Pick<ResourceSummary, "kind" | "slug">) {
  return kindRoutes[entry.kind] + "/" + entry.slug;
}

export function readKnowledgeFilters(params: URLSearchParams, kind?: ResourceKind) {
  const discipline = disciplines.find((option) => option === params.get("discipline")) ?? null;
  const inputPage = params.get("page") ?? "";
  const page = /^[1-9][0-9]{0,2}$/.test(inputPage) ? Math.min(Number(inputPage), 100) : 1;
  const topic = params.get("topic");
  const helpTopic =
    kind === "help" && topic && Object.prototype.hasOwnProperty.call(helpTopicLabel, topic)
      ? (topic as HelpTopic)
      : null;
  return {
    term: (params.get("q") ?? "").trim().slice(0, 120),
    kind: kind ?? null,
    discipline,
    page,
    helpTopic,
  };
}

export function filterHref(path: string, filters: KnowledgeFilters) {
  const query = new URLSearchParams();
  if (filters.term) query.set("q", filters.term);
  if (filters.discipline) query.set("discipline", filters.discipline);
  if (filters.helpTopic) query.set("topic", filters.helpTopic);
  if (filters.page > 1) query.set("page", String(filters.page));
  return path + (query.size ? "?" + query : "");
}
