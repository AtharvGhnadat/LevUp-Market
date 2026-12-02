import { isPreviewProjectSlug, type CatalogRecord } from "@/catalog/catalog-state";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export type PublishedProject = CatalogRecord & {
  imageId?: string;
  imagePath?: string;
  imageUrl?: string;
  preview?: true;
  hasPackages?: boolean;
};

type ProjectRow = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  project_type: PublishedProject["projectType"];
  delivery_type: PublishedProject["deliveryType"];
  difficulty: PublishedProject["difficulty"];
  technologies: string[];
  deliverables: string[];
  customizable: boolean;
  starting_price_paise: number;
  created_at: string;
  categories: { slug: string; name: string; image_id: string; display_order: number } | null;
  project_packages?: { price_paise: number }[];
};

type PackageRow = {
  id: string;
  name: string;
  short_description: string;
  price_paise: number;
  deliverables: string[];
  free_revisions?: number;
  revision_window_days?: number;
  support_days?: number;
};

export function isLocalCatalogEnabled() {
  return (
    typeof __LEVUP_CATALOG_PREVIEW__ !== "undefined" &&
    __LEVUP_CATALOG_PREVIEW__ &&
    ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)
  );
}

async function loadLocalCatalog() {
  if (
    typeof __LEVUP_CATALOG_PREVIEW__ !== "undefined" &&
    __LEVUP_CATALOG_PREVIEW__ &&
    isLocalCatalogEnabled()
  ) {
    return import("./catalog-preview");
  }
  return null;
}

const projectFields =
  "id,slug,title,summary,project_type,delivery_type,difficulty,technologies,deliverables,customizable,starting_price_paise,created_at,categories(slug,name,image_id,display_order)";

const projectCovers = new Map(
  Object.entries(
    import.meta.glob<string>("/src/assets/catalog/*.{avif,jpg,jpeg,png,webp}", {
      eager: true,
      import: "default",
      query: "?url",
    }),
  ).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1, path.lastIndexOf(".")), url]),
);

function toProject(row: ProjectRow): PublishedProject {
  const category = row.categories;
  const prices = row.project_packages?.map((item) => item.price_paise) ?? [];
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    category: category?.slug ?? "",
    categoryLabel: category?.name ?? "",
    projectType: row.project_type,
    deliveryType: row.delivery_type,
    difficulty: row.difficulty,
    technologies: row.technologies,
    deliverables: row.deliverables,
    customizable: row.customizable,
    startingPrice: prices.length
      ? Math.min(...prices)
      : row.starting_price_paise > 0
        ? row.starting_price_paise
        : null,
    hasPackages: prices.length > 0,
    createdAt: row.created_at,
    recommendedRank: category?.display_order ?? Number.MAX_SAFE_INTEGER,
    searchTerms: [],
    imageId: category && /^photo-[\w-]+$/.test(category.image_id) ? category.image_id : undefined,
    imageUrl: projectCovers.get(row.slug),
  };
}

export async function loadPublishedCatalog(signal: AbortSignal): Promise<PublishedProject[]> {
  if (!isSupabaseConfigured() || import.meta.env.MODE === "catalog-preview") {
    const preview = await loadLocalCatalog();
    if (preview) return preview.catalogPreviewProjects;
  }

  const client = getSupabaseClient();
  const batchSize = 200;
  const rows: ProjectRow[] = [];
  let total = Infinity;

  while (rows.length < total) {
    const offset = rows.length;
    const { data, error, count } = await client
      .from("projects")
      .select(
        `${projectFields},project_packages(price_paise)`,
        offset === 0 ? { count: "exact" } : undefined,
      )
      .eq("is_published", true)
      .order("id")
      .range(offset, offset + batchSize - 1)
      .abortSignal(signal)
      .returns<ProjectRow[]>();

    if (error) throw error;
    if (!data.length) break;
    rows.push(...data);
    if (count !== null) total = count;
    else if (total === Infinity && data.length < batchSize) break;
  }

  if (rows.length) return rows.map(toProject);
  const preview = await loadLocalCatalog();
  return preview?.catalogPreviewProjects ?? [];
}

export async function loadPublishedProject(
  slug: string,
  signal: AbortSignal,
): Promise<{ project: PublishedProject; packages: PackageRow[] } | null> {
  if (isPreviewProjectSlug(slug)) {
    const preview = await loadLocalCatalog();
    const project = preview?.catalogPreviewProjects.find((item) => item.slug === slug);
    if (project && project.startingPrice !== null) {
      return {
        project,
        packages: [
          {
            id: project.id,
            name: "Standard",
            price_paise: project.startingPrice,
            short_description: "Sample project package for testing the checkout flow.",
            deliverables: project.deliverables,
          },
        ],
      };
    }
  }

  const { data, error } = await getSupabaseClient()
    .from("projects")
    .select(
      `${projectFields},project_packages(id,name,short_description,price_paise,deliverables,free_revisions,revision_window_days,support_days)`,
    )
    .eq("slug", slug)
    .eq("is_published", true)
    .abortSignal(signal)
    .maybeSingle()
    .overrideTypes<ProjectRow & { project_packages: PackageRow[] }, { merge: false }>();

  if (error) throw error;
  if (!data) return null;
  return {
    project: toProject(data),
    packages: data.project_packages.sort((a, b) => a.price_paise - b.price_paise),
  };
}
