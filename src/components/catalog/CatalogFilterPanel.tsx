import { useId } from "react";
import { toggleArrayValue, type CatalogFilters } from "@/catalog/catalog-state";
import { filterGroups, type CatalogOptions } from "@/catalog/filter-options";
import { CheckboxOptions, FilterGroup } from "./FilterGroup";

export function CatalogFilterPanel({
  filters,
  options,
  onChange,
}: {
  filters: CatalogFilters;
  options: CatalogOptions;
  onChange: (filters: CatalogFilters) => void;
}) {
  const groupName = useId();
  const [category, ...secondaryGroups] = filterGroups;

  function renderGroup({ key, title, open }: (typeof filterGroups)[number]) {
    if (!options[key].length) return null;
    return (
      <FilterGroup
        key={key}
        title={title}
        count={filters[key].length}
        defaultOpen={open || filters[key].length > 0}
      >
        <CheckboxOptions
          name={key}
          options={options[key]}
          selected={filters[key]}
          onToggle={(value) =>
            onChange({ ...filters, [key]: toggleArrayValue(filters[key], value) })
          }
        />
      </FilterGroup>
    );
  }

  return (
    <div>
      {renderGroup(category)}
      <FilterGroup
        title="Price range"
        count={Number(Boolean(filters.minPrice)) + Number(Boolean(filters.maxPrice))}
        defaultOpen={Boolean(filters.minPrice || filters.maxPrice)}
      >
        <div className="grid grid-cols-2 gap-2 px-2">
          <PriceField
            label="Minimum (INR)"
            value={filters.minPrice}
            onChange={(minPrice) => onChange({ ...filters, minPrice })}
          />
          <PriceField
            label="Maximum (INR)"
            value={filters.maxPrice}
            onChange={(maxPrice) => onChange({ ...filters, maxPrice })}
          />
        </div>
      </FilterGroup>
      {secondaryGroups.map(renderGroup)}
      <FilterGroup
        title="Customization"
        count={filters.customization ? 1 : 0}
        defaultOpen={Boolean(filters.customization)}
      >
        {(
          [
            [null, "Any project"],
            ["offered", "Customization offered"],
            ["not-offered", "No customization"],
          ] as const
        ).map(([value, label]) => (
          <label
            key={label}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 text-[0.8125rem] text-alloy hover:bg-mineral has-checked:bg-volt-tint lg:min-h-8"
          >
            <input
              type="radio"
              name={groupName}
              checked={filters.customization === value}
              onChange={() => onChange({ ...filters, customization: value })}
              className="size-4 accent-alloy"
            />
            {label}
          </label>
        ))}
      </FilterGroup>
    </div>
  );
}

function PriceField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0 text-xs text-muted">
      {label}
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(event) => {
          const next = event.target.value;
          if (/^\d{0,9}(?:\.\d{0,2})?$/.test(next)) onChange(next);
        }}
        className="mt-1 h-10 w-full rounded-md border border-line bg-white px-2 text-base text-alloy lg:text-sm"
      />
    </label>
  );
}
