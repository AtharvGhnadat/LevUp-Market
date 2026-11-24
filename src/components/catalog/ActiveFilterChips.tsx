import { X } from "lucide-react";
import type { CatalogFilters } from "@/catalog/catalog-state";
import { filterGroups, optionLabel, type CatalogOptions } from "@/catalog/filter-options";

export function ActiveFilterChips({
  filters,
  options,
  onRemove,
  onClear,
}: {
  filters: CatalogFilters;
  options: CatalogOptions;
  onRemove: (key: keyof CatalogFilters, value: string) => void;
  onClear: () => void;
}) {
  const chips = filterGroups.flatMap(({ key }) =>
    filters[key].map((value) => ({
      key: key as keyof CatalogFilters,
      value,
      label: optionLabel(options, key, value),
    })),
  );
  if (filters.customization) {
    chips.push({
      key: "customization",
      value: filters.customization,
      label: filters.customization === "offered" ? "Customization offered" : "No customization",
    });
  }
  if (filters.minPrice)
    chips.push({ key: "minPrice", value: filters.minPrice, label: `Min ₹${filters.minPrice}` });
  if (filters.maxPrice)
    chips.push({ key: "maxPrice", value: filters.maxPrice, label: `Max ₹${filters.maxPrice}` });
  if (!chips.length) return null;

  return (
    <div className="catalog-filter-selection flex flex-wrap items-center gap-x-3 gap-y-1">
      <ul className="flex min-w-0 flex-wrap items-center gap-2" aria-label="Active filters">
        {chips.map(({ key, value, label }) => (
          <li key={`${key}-${value}`} className="min-w-0 max-w-full">
            <button
              type="button"
              onClick={() => onRemove(key, value)}
              className="inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-md border border-alloy/20 bg-white px-2.5 text-xs font-medium text-alloy hover:border-alloy"
              aria-label={`Remove ${label} filter`}
            >
              <span className="truncate">{label}</span>
              <X aria-hidden="true" className="size-3.5 shrink-0 text-copper-ink" />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onClear}
        className="min-h-10 shrink-0 text-xs font-semibold text-copper-ink underline-offset-4 hover:underline"
      >
        Clear all filters
      </button>
    </div>
  );
}
