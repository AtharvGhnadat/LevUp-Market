import { SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { CatalogFilters } from "@/catalog/catalog-state";
import { activeFilterCount } from "@/catalog/catalog-state";
import type { CatalogOptions } from "@/catalog/filter-options";
import { Button } from "@/components/ui/Button";
import { CatalogFilterPanel } from "./CatalogFilterPanel";

export function MobileFilterDrawer({
  open,
  filters,
  options,
  resultsCount,
  onChange,
  onClear,
  onClose,
}: {
  open: boolean;
  filters: CatalogFilters;
  options: CatalogOptions;
  resultsCount: number;
  onChange: (filters: CatalogFilters) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) dialogRef.current?.close();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      id="catalog-filter-drawer"
      aria-label="Catalog filters"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="catalog-filter-drawer inset-x-0 bottom-0 mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl border border-line bg-white p-0 text-alloy backdrop:bg-alloy/55 open:flex lg:hidden"
    >
      <div className="flex shrink-0 items-center justify-between border-b border-line bg-mineral/70 px-4 py-2">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold">
          <SlidersHorizontal aria-hidden="true" className="h-5 w-5 text-copper-ink" />
          Filters
          {activeFilterCount(filters) > 0 && (
            <span className="rounded-full bg-copper-tint px-2 py-0.5 text-xs text-copper-ink">
              {activeFilterCount(filters)}
            </span>
          )}
        </h2>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="grid size-11 place-items-center rounded-sm hover:bg-mineral"
          aria-label="Close filters"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-3 py-2">
        <CatalogFilterPanel filters={filters} options={options} onChange={onChange} />
      </div>
      <div className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 border-t border-line px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onClear}
          disabled={activeFilterCount(filters) === 0}
          className="h-11 px-2 text-sm font-semibold text-copper-ink hover:underline disabled:opacity-50"
        >
          Clear all
        </button>
        <Button
          onClick={() => dialogRef.current?.close()}
          variant="ink"
          size="md"
          className="min-h-11 w-full"
        >
          Show {resultsCount} {resultsCount === 1 ? "project" : "projects"}
        </Button>
      </div>
    </dialog>
  );
}
