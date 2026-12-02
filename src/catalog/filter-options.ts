import {
  filterCatalog,
  matchesCatalogCategory,
  type CatalogFilters,
  type CatalogRecord,
} from "./catalog-state";
import {
  catalogDeliveryLabels,
  deliverableLabels,
  difficultyLabels,
  projectTypeLabels,
} from "@/data/catalog-projects";
import { categories } from "@/data/categories";

export const filterGroups = [
  { key: "categories", title: "Category", open: true },
  { key: "deliveryTypes", title: "Delivery", open: false },
  { key: "projectTypes", title: "Project type", open: false },
  { key: "technologies", title: "Technology", open: false },
  { key: "difficulties", title: "Difficulty", open: false },
  { key: "deliverables", title: "Deliverables", open: false },
] as const;

export type OptionKey = (typeof filterGroups)[number]["key"];
export type CatalogOption = { value: string; label: string; count?: number };
export type CatalogOptions = Record<OptionKey, CatalogOption[]>;

export function optionLabel(options: CatalogOptions, key: OptionKey, value: string) {
  const label = options[key].find((option) => option.value === value)?.label;
  return (
    label ??
    (key === "categories"
      ? categories.find((category) => category.slug === value)?.name
      : undefined) ??
    value
  );
}

export function catalogOptions(projects: CatalogRecord[], filters: CatalogFilters): CatalogOptions {
  function options(
    values: string[],
    labels?: Record<string, string>,
    count?: (value: string) => number,
  ): CatalogOption[] {
    return [...new Set(values.filter(Boolean))]
      .map((value) => ({
        value,
        label:
          labels && Object.prototype.hasOwnProperty.call(labels, value) ? labels[value] : value,
        count: count?.(value),
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  const categoryLabels = Object.fromEntries([
    ...categories.map(({ slug, name }) => [slug, name]),
    ...projects.map(({ category, categoryLabel }) => [category, categoryLabel]),
  ]);
  const categoryScope = filterCatalog(projects, { ...filters, categories: [] });
  const deliveryScope = filterCatalog(projects, { ...filters, deliveryTypes: [] });

  return {
    categories: options(
      [...projects.map((p) => p.category), ...filters.categories],
      categoryLabels,
      (category) =>
        categoryScope.filter((project) => matchesCatalogCategory(project.category, category))
          .length,
    ),
    deliveryTypes: options(
      [...projects.map((p) => p.deliveryType), ...filters.deliveryTypes],
      catalogDeliveryLabels,
      (delivery) => deliveryScope.filter((project) => project.deliveryType === delivery).length,
    ),
    projectTypes: options(
      [...projects.map((p) => p.projectType), ...filters.projectTypes],
      projectTypeLabels,
    ),
    technologies: options([...projects.flatMap((p) => p.technologies), ...filters.technologies]),
    difficulties: options(
      [...projects.map((p) => p.difficulty), ...filters.difficulties],
      difficultyLabels,
    ),
    deliverables: options(
      [...projects.flatMap((p) => p.deliverables), ...filters.deliverables],
      deliverableLabels,
    ),
  };
}
