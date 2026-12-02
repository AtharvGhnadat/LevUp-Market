import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import type { CatalogOption } from "@/catalog/filter-options";

export function FilterGroup({
  title,
  count = 0,
  children,
  defaultOpen = true,
}: {
  title: string;
  count?: number;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details className="group border-b border-line last:border-b-0" open={defaultOpen}>
      <summary className="mx-1 flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-md px-2 text-sm font-semibold text-ink hover:bg-mineral [&::-webkit-details-marker]:hidden">
        <span>
          {title}
          {count > 0 && (
            <span className="ml-2 inline-flex min-w-5 justify-center rounded-full bg-copper-tint px-1.5 py-0.5 text-[0.6875rem] text-copper-ink">
              {count}
            </span>
          )}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-muted group-open:rotate-180 motion-safe:transition-transform motion-safe:duration-150"
        />
      </summary>
      <div className="catalog-filter-options px-1 pb-2">{children}</div>
    </details>
  );
}

export function CheckboxOptions({
  name,
  options,
  selected,
  onToggle,
}: {
  name: string;
  options: CatalogOption[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <ul>
      {options.map((option) => (
        <li key={option.value}>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-[0.8125rem] leading-4 text-alloy hover:bg-mineral has-checked:bg-volt-tint lg:min-h-8">
            <input
              type="checkbox"
              name={name}
              value={option.value}
              checked={selected.includes(option.value)}
              aria-description={
                option.count === undefined ? undefined : `${option.count} matching projects`
              }
              onChange={() => onToggle(option.value)}
              className="size-4 shrink-0 accent-alloy"
            />
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{option.label}</span>
            {option.count !== undefined && (
              <span aria-hidden="true" className="shrink-0 text-xs text-muted tabular-nums">
                {option.count}
              </span>
            )}
          </label>
        </li>
      ))}
    </ul>
  );
}
