export const resourceLibraryRoutes = {
  guide: "/resources/guides",
  doc: "/resources/docs",
  help: "/resources/help",
} as const;
export const kindRoutes = {
  guide: resourceLibraryRoutes.guide,
  doc: `${resourceLibraryRoutes.doc}/projects`,
  help: `${resourceLibraryRoutes.help}/articles`,
} as const;
export const disciplines = ["hardware", "software", "hybrid"] as const;
export type Discipline = (typeof disciplines)[number];
export type ResourceKind = keyof typeof kindRoutes;
export const disciplineLabel = { hardware: "Hardware", software: "Software", hybrid: "Hybrid" };
export const kindLabel = { guide: "Guide", doc: "Documentation", help: "Help article" };
export const guideTopics = [
  "choosing",
  "buying",
  "files",
  "getting-started",
  "troubleshooting",
] as const;
export type GuideTopic = (typeof guideTopics)[number];
export const guideTopicLabel: Record<GuideTopic, string> = {
  choosing: "Choosing a project",
  buying: "Buying & delivery",
  files: "Files & access",
  "getting-started": "Getting started",
  troubleshooting: "Troubleshooting",
};
export function readGuideTopic(value: string | null): GuideTopic | null {
  return value && guideTopics.includes(value as GuideTopic) ? (value as GuideTopic) : null;
}
export const docTopics = [
  "getting-started",
  "hardware-setup",
  "software-environment",
  "hybrid-integration",
  "files-formats",
  "troubleshooting",
] as const;
export type DocTopic = (typeof docTopics)[number];
export const docTopicLabel: Record<DocTopic, string> = {
  "getting-started": "Getting started",
  "hardware-setup": "Hardware setup",
  "software-environment": "Software environment",
  "hybrid-integration": "Hybrid integration",
  "files-formats": "Files & formats",
  troubleshooting: "Troubleshooting",
};
export function readDocTopic(value: string | null): DocTopic | null {
  return value && docTopics.includes(value as DocTopic) ? (value as DocTopic) : null;
}
export const helpTopics = [
  "purchases",
  "files",
  "delivery",
  "changes",
  "technical",
  "account",
] as const;
export type HelpTopic = (typeof helpTopics)[number];
export const helpTopicLabel: Record<HelpTopic, string> = {
  purchases: "Orders and Payments",
  files: "Digital Downloads",
  delivery: "Hardware Delivery",
  changes: "Project Customization",
  technical: "Technical Support",
  account: "Account and Security",
};
export function readHelpTopic(value: string | null): HelpTopic | null {
  return value && helpTopics.includes(value as HelpTopic) ? (value as HelpTopic) : null;
}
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
  guide_topic?: GuideTopic | null;
  doc_topic?: DocTopic | null;
};
export type KnowledgeFilters = {
  term: string;
  kind: ResourceKind | null;
  discipline: Discipline | null;
  page: number;
  helpTopic: HelpTopic | null;
  guideTopic?: GuideTopic | null;
  docTopic?: DocTopic | null;
};

export function knowledgeHref(entry: Pick<ResourceSummary, "kind" | "slug">) {
  return kindRoutes[entry.kind] + "/" + entry.slug;
}

export function readKnowledgeFilters(
  params: URLSearchParams,
  kind?: ResourceKind,
): KnowledgeFilters {
  const requestedDiscipline = params.get("discipline");
  const discipline = disciplines.find((option) => option === requestedDiscipline) ?? null;
  const inputPage = params.get("page") ?? "";
  const page =
    (!requestedDiscipline || discipline) && /^[1-9][0-9]{0,2}$/.test(inputPage)
      ? Math.min(Number(inputPage), 100)
      : 1;
  const helpTopic = kind === "help" ? readHelpTopic(params.get("topic")) : null;
  const guideTopic = kind === "guide" ? readGuideTopic(params.get("topic")) : null;
  const docTopic = kind === "doc" ? readDocTopic(params.get("topic")) : null;
  return {
    term: (params.get("q") ?? "").trim().slice(0, 120),
    kind: kind ?? null,
    discipline,
    page,
    helpTopic,
    guideTopic,
    docTopic,
  };
}

export function filterHref(path: string, filters: KnowledgeFilters) {
  const query = new URLSearchParams();
  if (filters.term) query.set("q", filters.term);
  if (filters.discipline) query.set("discipline", filters.discipline);
  if (filters.helpTopic) query.set("topic", filters.helpTopic);
  else if (filters.guideTopic) query.set("topic", filters.guideTopic);
  else if (filters.docTopic) query.set("topic", filters.docTopic);
  if (filters.page > 1) query.set("page", String(filters.page));
  return path + (query.size ? "?" + query : "");
}
