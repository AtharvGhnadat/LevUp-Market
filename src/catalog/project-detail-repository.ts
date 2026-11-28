import { isLocalCatalogEnabled } from "@/catalog/catalog-repository";
import { isPreviewProjectSlug } from "@/catalog/catalog-state";
import { categories } from "@/data/categories";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

const difficultyLabels: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export type PackageEdition = "Pro" | "Elite" | "Ultimate";
export type DeliveryMethodCode = "digital" | "physical_kit" | "hybrid";
export type PackageStockStatus = "in_stock" | "limited" | "out_of_stock";

export type DeliveryMethodOption = {
  code: DeliveryMethodCode;
  label: string;
  shortLabel: string;
  description: string;
  requiresShippingAddress: boolean;
  sortOrder: number;
};

export type ProjectPackageDetail = {
  id: string;
  name: PackageEdition;
  editionRank: 1 | 2 | 3;
  pricePaise: number;
  shortDescription: string;
  deliverables: string[];
  freeRevisions: number;
  revisionWindowDays: number;
  supportDays: number;
  supportSummary: string;
  deliveryEstimate: string;
  isAvailable: boolean;
  stockStatus: PackageStockStatus;
  allowedDeliveryMethods: DeliveryMethodCode[];
  deliveryFeesPaise: Partial<Record<DeliveryMethodCode, number>>;
  featureMatrix: Record<string, boolean | string>;
  footnote?: string;
};

export type ProjectMediaItem = {
  id: string;
  imageUrl?: string;
  imageId?: string;
  altText: string;
  caption: string;
  focusPosition: string;
  sortOrder: number;
  isPrimary: boolean;
};

export type ProjectCapability = {
  title: string;
  description: string;
  icon: "droplets" | "cog" | "wifi" | "sprout";
};

export type ProjectSpecRow = {
  label: string;
  value: string;
};

export type ComparisonFeatureRow = {
  label: string;
  featureKey: string;
};

export type DeliverySummaryItem = {
  title: string;
  description: string;
  icon: "folder" | "book" | "headphones";
};

export type ProjectFaqItem = {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
};

export type EntitledDeliverableFile = {
  id: string;
  editionName: PackageEdition;
  fileLabel: string;
  fileKind: string;
  fileSizeBytes: number;
};

export type RelatedProjectSummary = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  categorySlug: string;
  categoryLabel: string;
  startingPricePaise: number | null;
  imageUrl?: string;
  imageId?: string;
};

export type ProjectDetailRecord = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  categorySlug: string;
  categoryLabel: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  difficultyLabel: string;
  projectType: string;
  deliveryType: string;
  technologies: string[];
  deliverablesSummaryList: string[];
  customizable: boolean;
  startingPricePaise: number | null;
  preview?: true;
  imageId?: string;
  primaryImageUrl?: string;
  overviewParagraphs: string[];
  capabilities: ProjectCapability[];
  technicalSpecs: ProjectSpecRow[];
  comparisonFeatures: ComparisonFeatureRow[];
  deliverySummary: DeliverySummaryItem[];
  securityNotice: string;
  requirements: string[];
  compatibility: string[];
  exclusions: string[];
  customizationSummary: string;
  packages: ProjectPackageDetail[];
  media: ProjectMediaItem[];
  faqs: ProjectFaqItem[];
  deliveryMethods: DeliveryMethodOption[];
  relatedProjects: RelatedProjectSummary[];
};

const DEFAULT_DELIVERY_METHODS: DeliveryMethodOption[] = [
  {
    code: "digital",
    label: "Digital deliverables (recommended)",
    shortLabel: "Digital deliverables",
    description:
      "Instant signed access to licensed edition files, documentation, and setup guidance after order confirmation.",
    requiresShippingAddress: false,
    sortOrder: 1,
  },
  {
    code: "physical_kit",
    label: "Tested hardware kit (courier dispatch)",
    shortLabel: "Hardware kit",
    description:
      "Pre-verified hardware components packed and dispatched with tracked courier delivery.",
    requiresShippingAddress: true,
    sortOrder: 2,
  },
  {
    code: "hybrid",
    label: "Digital deliverables + Hardware kit",
    shortLabel: "Digital + Hardware kit",
    description: "Immediate digital downloads plus tested hardware components dispatched together.",
    requiresShippingAddress: true,
    sortOrder: 3,
  },
];

const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const CATEGORY_LABELS = new Map(categories.map((category) => [category.slug, category.name]));

type RawPackageRow = {
  id: string;
  name: string;
  edition_rank?: number | null;
  short_description: string;
  price_paise: number;
  deliverables?: string[] | null;
  free_revisions?: number | null;
  revision_window_days?: number | null;
  support_days?: number | null;
  is_available?: boolean | null;
  stock_status?: string | null;
  delivery_estimate?: string | null;
  support_summary?: string | null;
  allowed_delivery_methods?: string[] | null;
  delivery_fees_paise?: Record<string, unknown> | null;
  feature_matrix?: Record<string, unknown> | null;
  footnote?: string | null;
};

type RawMediaRow = {
  id: string;
  image_url?: string | null;
  image_id?: string | null;
  alt_text: string;
  caption?: string | null;
  focus_position?: string | null;
  sort_order?: number | null;
  is_primary?: boolean | null;
};

type RawFaqRow = {
  id: string;
  question: string;
  answer: string;
  sort_order?: number | null;
};

type RawProjectDetailRow = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  project_type: string;
  delivery_type: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  technologies: string[] | null;
  deliverables: string[] | null;
  customizable: boolean;
  starting_price_paise: number | null;
  primary_image_url?: string | null;
  recommended_rank?: number | null;
  overview_paragraphs?: string[] | null;
  what_it_does?: unknown;
  technical_specs?: unknown;
  comparison_features?: unknown;
  delivery_summary?: unknown;
  security_notice?: string | null;
  requirements?: string[] | null;
  compatibility?: string[] | null;
  exclusions?: string[] | null;
  customization_summary?: string | null;
  categories: { slug: string; name: string; image_id: string; display_order: number } | null;
  project_packages?: RawPackageRow[] | null;
  project_media?: RawMediaRow[] | null;
  project_faqs?: RawFaqRow[] | null;
};

type RawDeliveryMethodRow = {
  code: string;
  label: string;
  short_label: string;
  description: string;
  requires_shipping_address: boolean;
  sort_order: number;
};

type RawRelatedRow = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  starting_price_paise: number | null;
  primary_image_url?: string | null;
  categories: { slug: string; name: string; image_id: string } | null;
};

export function normalizePackageEdition(name: string): {
  edition: PackageEdition;
  rank: 1 | 2 | 3;
} {
  const lower = name.trim().toLowerCase();
  if (lower === "ultimate" || lower === "premium") {
    return { edition: "Ultimate", rank: 3 };
  }
  if (lower === "elite" || lower === "standard") {
    return { edition: "Elite", rank: 2 };
  }
  return { edition: "Pro", rank: 1 };
}

export function safeMediaUrl(url: string | null | undefined): string | undefined {
  if (typeof url !== "string") return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function asCapabilities(value: unknown): ProjectCapability[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => {
      const iconRaw = String(item.icon ?? "cog");
      const icon: ProjectCapability["icon"] =
        iconRaw === "droplets" || iconRaw === "wifi" || iconRaw === "sprout" ? iconRaw : "cog";
      return {
        title: String(item.title ?? "").trim(),
        description: String(item.description ?? "").trim(),
        icon,
      };
    })
    .filter((item) => item.title.length > 0 && item.description.length > 0);
}

function asSpecs(value: unknown): ProjectSpecRow[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      label: String(item.label ?? "").trim(),
      value: String(item.value ?? "").trim(),
    }))
    .filter((item) => item.label.length > 0 && item.value.length > 0);
}

function asComparisonFeatures(value: unknown): ComparisonFeatureRow[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      label: String(item.label ?? "").trim(),
      featureKey: String(item.featureKey ?? "").trim(),
    }))
    .filter((item) => item.label.length > 0 && item.featureKey.length > 0);
}

function asDeliverySummary(value: unknown): DeliverySummaryItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => {
      const iconRaw = String(item.icon ?? "folder");
      const icon: DeliverySummaryItem["icon"] =
        iconRaw === "book" || iconRaw === "headphones" ? iconRaw : "folder";
      return {
        title: String(item.title ?? "").trim(),
        description: String(item.description ?? "").trim(),
        icon,
      };
    })
    .filter((item) => item.title.length > 0 && item.description.length > 0);
}

function mapDeliveryMethodCode(value: string): DeliveryMethodCode | null {
  if (value === "digital" || value === "physical_kit" || value === "hybrid") return value;
  if (value === "physical") return "physical_kit";
  return null;
}

function normalizePackages(
  raw: RawPackageRow[] | null | undefined,
  deliveryType: string,
): ProjectPackageDetail[] {
  const defaultMethod = mapDeliveryMethodCode(deliveryType) ?? "digital";

  return (raw ?? [])
    .map((pkg): ProjectPackageDetail => {
      const { edition, rank } = normalizePackageEdition(pkg.name);
      const allowed = (pkg.allowed_delivery_methods ?? [])
        .map(mapDeliveryMethodCode)
        .filter((code): code is DeliveryMethodCode => code !== null);
      const allowedDeliveryMethods: DeliveryMethodCode[] =
        allowed.length > 0 ? allowed : [defaultMethod];

      const deliveryFeesPaise: Partial<Record<DeliveryMethodCode, number>> = {};
      if (pkg.delivery_fees_paise && typeof pkg.delivery_fees_paise === "object") {
        for (const method of allowedDeliveryMethods) {
          const val = pkg.delivery_fees_paise[method];
          if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
            deliveryFeesPaise[method] = val;
          }
        }
      }

      const featureMatrix: Record<string, boolean | string> = {};
      if (pkg.feature_matrix && typeof pkg.feature_matrix === "object") {
        for (const [key, val] of Object.entries(pkg.feature_matrix)) {
          if (typeof val === "boolean" || typeof val === "string") {
            featureMatrix[key] = val;
          }
        }
      }

      const stockStatus: PackageStockStatus =
        pkg.stock_status === "limited" || pkg.stock_status === "out_of_stock"
          ? pkg.stock_status
          : "in_stock";

      return {
        id: pkg.id,
        name: edition,
        editionRank:
          pkg.edition_rank === 1 || pkg.edition_rank === 2 || pkg.edition_rank === 3
            ? pkg.edition_rank
            : rank,
        pricePaise: pkg.price_paise,
        shortDescription: pkg.short_description,
        deliverables: asStringArray(pkg.deliverables),
        freeRevisions: pkg.free_revisions ?? 1,
        revisionWindowDays: pkg.revision_window_days ?? 14,
        supportDays: pkg.support_days ?? 14,
        supportSummary:
          pkg.support_summary?.trim() ||
          `Support: ${pkg.support_days ?? 14} days. Included revisions: ${pkg.free_revisions ?? 1} within ${pkg.revision_window_days ?? 14} days.`,
        deliveryEstimate: pkg.delivery_estimate?.trim() || "Instant digital access",
        isAvailable: pkg.is_available !== false && stockStatus !== "out_of_stock",
        stockStatus,
        allowedDeliveryMethods,
        deliveryFeesPaise,
        featureMatrix,
        footnote: pkg.footnote?.trim() || undefined,
      };
    })
    .sort((a, b) => a.editionRank - b.editionRank || a.pricePaise - b.pricePaise);
}

const FULL_DETAIL_SELECT =
  "id,slug,title,summary,project_type,delivery_type,difficulty,technologies,deliverables,customizable,starting_price_paise,primary_image_url,overview_paragraphs,what_it_does,technical_specs,comparison_features,delivery_summary,security_notice,requirements,compatibility,exclusions,customization_summary,categories(slug,name,image_id,display_order),project_packages(id,name,edition_rank,short_description,price_paise,deliverables,free_revisions,revision_window_days,support_days,is_available,stock_status,delivery_estimate,support_summary,allowed_delivery_methods,delivery_fees_paise,feature_matrix,footnote),project_media(id,image_url,image_id,alt_text,caption,focus_position,sort_order,is_primary),project_faqs(id,question,answer,sort_order)";

const BASE_DETAIL_SELECT =
  "id,slug,title,summary,project_type,delivery_type,difficulty,technologies,deliverables,customizable,starting_price_paise,categories(slug,name,image_id,display_order),project_packages(id,name,short_description,price_paise,deliverables,free_revisions,revision_window_days,support_days)";

function isSchemaFallbackError(code: string | undefined): boolean {
  return Boolean(code && ["42703", "PGRST200", "PGRST204", "PGRST205", "42P01"].includes(code));
}

function toProjectDetailRecord(
  row: RawProjectDetailRow,
  deliveryMethods: DeliveryMethodOption[],
  relatedProjects: RelatedProjectSummary[],
): ProjectDetailRecord {
  const categorySlug = row.categories?.slug ?? "other";
  const categoryLabel = row.categories?.name ?? CATEGORY_LABELS.get(categorySlug) ?? "Engineering";
  const categoryImageId =
    row.categories?.image_id && /^photo-[\w-]+$/.test(row.categories.image_id)
      ? row.categories.image_id
      : undefined;

  const packages = normalizePackages(row.project_packages, row.delivery_type);
  const lowestPrice = packages.reduce<number | null>(
    (min, pkg) => (min === null || pkg.pricePaise < min ? pkg.pricePaise : min),
    row.starting_price_paise,
  );

  const rawMedia = (row.project_media ?? [])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  const primaryUrl = safeMediaUrl(row.primary_image_url);
  const media: ProjectMediaItem[] =
    rawMedia.length > 0
      ? rawMedia.map((item, idx) => ({
          id: item.id,
          imageUrl: safeMediaUrl(item.image_url),
          imageId:
            item.image_id && /^photo-[\w-]+$/.test(item.image_id) ? item.image_id : undefined,
          altText: item.alt_text,
          caption: item.caption?.trim() || row.title,
          focusPosition: item.focus_position?.trim() || "50% 50%",
          sortOrder: item.sort_order ?? idx + 1,
          isPrimary: Boolean(item.is_primary),
        }))
      : primaryUrl || categoryImageId
        ? [
            {
              id: `${row.id}-primary`,
              imageUrl: primaryUrl,
              imageId: primaryUrl ? undefined : categoryImageId,
              altText: `${row.title} overview media`,
              caption: row.title,
              focusPosition: "50% 50%",
              sortOrder: 1,
              isPrimary: true,
            },
          ]
        : [];

  const faqs: ProjectFaqItem[] = (row.project_faqs ?? [])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((faq, idx) => ({
      id: faq.id,
      question: faq.question,
      answer: faq.answer,
      sortOrder: faq.sort_order ?? idx + 1,
    }));

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    categorySlug,
    categoryLabel,
    difficulty: row.difficulty,
    difficultyLabel: difficultyLabels[row.difficulty] ?? row.difficulty,
    projectType: row.project_type,
    deliveryType: row.delivery_type,
    technologies: asStringArray(row.technologies),
    deliverablesSummaryList: asStringArray(row.deliverables),
    customizable: row.customizable,
    startingPricePaise: lowestPrice,
    imageId: categoryImageId,
    primaryImageUrl: primaryUrl ?? media[0]?.imageUrl,
    overviewParagraphs: asStringArray(row.overview_paragraphs),
    capabilities: asCapabilities(row.what_it_does),
    technicalSpecs: asSpecs(row.technical_specs),
    comparisonFeatures: asComparisonFeatures(row.comparison_features),
    deliverySummary: asDeliverySummary(row.delivery_summary),
    securityNotice:
      row.security_notice?.trim() ||
      "Detailed source code and build files available only with an eligible purchase.",
    requirements: asStringArray(row.requirements),
    compatibility: asStringArray(row.compatibility),
    exclusions: asStringArray(row.exclusions),
    customizationSummary:
      row.customization_summary?.trim() ||
      "Need changes to this project (features, hardware, or integration)? We can customize it for your application.",
    packages,
    media,
    faqs,
    deliveryMethods,
    relatedProjects,
  };
}

async function loadDeliveryMethods(signal: AbortSignal): Promise<DeliveryMethodOption[]> {
  if (!isSupabaseConfigured()) return DEFAULT_DELIVERY_METHODS;
  try {
    const { data, error } = await getSupabaseClient()
      .from("delivery_methods")
      .select("code,label,short_label,description,requires_shipping_address,sort_order")
      .order("sort_order")
      .abortSignal(signal)
      .returns<RawDeliveryMethodRow[]>();

    if (error || !Array.isArray(data) || data.length === 0) {
      return DEFAULT_DELIVERY_METHODS;
    }

    const mapped = data
      .map((row): DeliveryMethodOption | null => {
        const code = mapDeliveryMethodCode(row.code);
        if (!code) return null;
        return {
          code,
          label: row.label,
          shortLabel: row.short_label,
          description: row.description,
          requiresShippingAddress: row.requires_shipping_address,
          sortOrder: row.sort_order,
        };
      })
      .filter((item): item is DeliveryMethodOption => item !== null);

    return mapped.length > 0 ? mapped : DEFAULT_DELIVERY_METHODS;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    return DEFAULT_DELIVERY_METHODS;
  }
}

async function loadRelatedProjectsFromDb(
  currentProjectId: string,
  categorySlug: string,
  signal: AbortSignal,
): Promise<RelatedProjectSummary[]> {
  if (!isSupabaseConfigured()) return [];
  const client = getSupabaseClient();
  const query = async (columns: string) =>
    client
      .from("projects")
      .select(columns)
      .eq("is_published", true)
      .neq("id", currentProjectId)
      .limit(12)
      .abortSignal(signal)
      .returns<RawRelatedRow[]>();

  try {
    let result = await query(
      "id,slug,title,summary,starting_price_paise,primary_image_url,categories(slug,name,image_id)",
    );
    if (result.error && isSchemaFallbackError(result.error.code)) {
      result = await query(
        "id,slug,title,summary,starting_price_paise,categories(slug,name,image_id)",
      );
    }
    if (result.error || !Array.isArray(result.data)) return [];

    return result.data
      .map((row): RelatedProjectSummary => ({
        id: row.id,
        slug: row.slug,
        title: row.title,
        summary: row.summary,
        categorySlug: row.categories?.slug ?? "other",
        categoryLabel: row.categories?.name ?? "Engineering",
        startingPricePaise: row.starting_price_paise,
        imageUrl: safeMediaUrl(row.primary_image_url),
        imageId:
          row.categories?.image_id && /^photo-[\w-]+$/.test(row.categories.image_id)
            ? row.categories.image_id
            : undefined,
      }))
      .sort(
        (a, b) => Number(b.categorySlug === categorySlug) - Number(a.categorySlug === categorySlug),
      )
      .slice(0, 3);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    return [];
  }
}

export async function loadProjectDetailFromDb(
  slug: string,
  signal: AbortSignal,
): Promise<ProjectDetailRecord | null> {
  if (isPreviewProjectSlug(slug) && isLocalCatalogEnabled()) {
    const preview = await import("./catalog-preview");
    const item = preview.catalogPreviewProjects.find((candidate) => candidate.slug === slug);
    if (!item || item.startingPrice === null) return null;
    const methodCode = mapDeliveryMethodCode(item.deliveryType) ?? "digital";
    const allowedMethods: DeliveryMethodCode[] =
      methodCode === "hybrid" ? ["digital", "hybrid"] : [methodCode];
    return {
      id: item.id,
      slug: item.slug,
      title: item.title,
      summary: item.summary,
      categorySlug: item.category,
      categoryLabel: item.categoryLabel,
      difficulty: item.difficulty,
      difficultyLabel: difficultyLabels[item.difficulty],
      projectType: item.projectType,
      deliveryType: item.deliveryType,
      technologies: item.technologies,
      deliverablesSummaryList: item.deliverables,
      customizable: item.customizable,
      startingPricePaise: item.startingPrice,
      preview: true,
      imageId: item.imageId,
      overviewParagraphs: [item.summary],
      capabilities: [],
      technicalSpecs: [],
      comparisonFeatures: [],
      deliverySummary: [],
      securityNotice:
        "Detailed source code and build files available only with an eligible purchase.",
      requirements: [],
      compatibility: [],
      exclusions: [],
      customizationSummary:
        "Need changes to this project? Request a custom engineering modification.",
      packages: [
        {
          id: `${item.slug}-pro`,
          name: "Pro",
          editionRank: 1,
          pricePaise: item.startingPrice,
          shortDescription: "Complete local preview configuration.",
          deliverables: item.deliverables,
          freeRevisions: 1,
          revisionWindowDays: 14,
          supportDays: 14,
          supportSummary: "Support: 14 days. Included revisions: 1 within 14 days.",
          deliveryEstimate:
            methodCode === "digital" ? "Instant digital access" : "3–5 business days",
          isAvailable: true,
          stockStatus: "in_stock",
          allowedDeliveryMethods: allowedMethods,
          deliveryFeesPaise: { digital: 0 },
          featureMatrix: {},
        },
      ],
      media: [],
      faqs: [],
      deliveryMethods: DEFAULT_DELIVERY_METHODS,
      relatedProjects: [],
    };
  }

  if (!isSupabaseConfigured()) {
    throw new Error("Project catalog connection is not configured.");
  }

  const client = getSupabaseClient();
  const readProject = (columns: string) =>
    client
      .from("projects")
      .select(columns)
      .eq("slug", slug)
      .eq("is_published", true)
      .abortSignal(signal)
      .maybeSingle<RawProjectDetailRow>();

  let result = await readProject(FULL_DETAIL_SELECT);
  if (result.error && isSchemaFallbackError(result.error.code)) {
    result = await readProject(BASE_DETAIL_SELECT);
  }
  if (result.error) {
    throw new Error("Could not load project details.");
  }
  if (!result.data) {
    return null;
  }

  const categorySlug = result.data.categories?.slug ?? "other";
  const [deliveryMethods, relatedProjects] = await Promise.all([
    loadDeliveryMethods(signal),
    loadRelatedProjectsFromDb(result.data.id, categorySlug, signal),
  ]);

  return toProjectDetailRecord(result.data, deliveryMethods, relatedProjects);
}

type RawDeliverableFileRow = {
  id: string;
  edition_name: string;
  file_label: string;
  file_kind: string;
  file_size_bytes: number;
};

export async function loadEntitledDeliverables(
  projectId: string,
  signal?: AbortSignal,
): Promise<EntitledDeliverableFile[]> {
  if (!isSupabaseConfigured() || !projectId) return [];
  try {
    const client = getSupabaseClient();
    const { data: sessionData } = await client.auth.getSession();
    const user = sessionData.session?.user;
    if (!user || user.is_anonymous) return [];

    const query = client
      .from("project_deliverable_files")
      .select("id,edition_name,file_label,file_kind,file_size_bytes")
      .eq("project_id", projectId)
      .eq("is_active", true)
      .order("edition_name");

    const result = await (signal ? query.abortSignal(signal) : query).returns<
      RawDeliverableFileRow[]
    >();
    if (result.error || !Array.isArray(result.data)) return [];

    return result.data.map((row) => ({
      id: row.id,
      editionName: normalizePackageEdition(row.edition_name).edition,
      fileLabel: row.file_label,
      fileKind: row.file_kind,
      fileSizeBytes: row.file_size_bytes,
    }));
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    return [];
  }
}

export async function downloadProjectDeliverable(deliverableId: string): Promise<void> {
  if (!UUID_PATTERN.test(deliverableId)) {
    throw new Error("Invalid deliverable identifier.");
  }
  const result = await getSupabaseClient().functions.invoke<{
    url?: string;
    error?: string;
  }>("project-files", {
    body: { target: deliverableId },
  });
  if (result.error || !result.data?.url) {
    throw new Error("Could not authorize download for this file.");
  }
  const url = new URL(result.data.url);
  if (
    url.protocol !== "https:" &&
    !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))
  ) {
    throw new Error("Received an unsafe download URL.");
  }
  window.location.assign(url.href);
}
