import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export function CatalogPagination({
  page,
  pageCount,
  pageStart,
  pageEnd,
  total,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  pageStart: number;
  pageEnd: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  if (pageCount <= 1) return null;
  const pageNumbers = Array.from(new Set([1, page - 1, page, page + 1, pageCount]))
    .filter((number) => number >= 1 && number <= pageCount)
    .sort((a, b) => a - b);
  return (
    <nav
      aria-label="Catalog pagination"
      className="catalog-pagination flex flex-wrap items-center justify-between gap-2"
    >
      <p className="text-xs text-muted tabular-nums">
        {pageStart}–{pageEnd} of {total} projects
      </p>
      <ul className="flex flex-wrap items-center justify-center gap-1">
        <li>
          <PageButton
            label="Previous page"
            disabled={page === 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </PageButton>
        </li>
        {pageNumbers.map((number, index) => (
          <li key={number}>
            <PageButton
              label={`Page ${number}${index > 0 && number - pageNumbers[index - 1] > 1 ? " (skip pages)" : ""}`}
              current={number === page}
              onClick={() => onPageChange(number)}
            >
              {number}
            </PageButton>
          </li>
        ))}
        <li>
          <PageButton
            label="Next page"
            disabled={page === pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </PageButton>
        </li>
      </ul>
    </nav>
  );
}

function PageButton({
  label,
  current = false,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  current?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={current ? "page" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-11 min-w-10 items-center justify-center rounded-md border px-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45 motion-safe:transition-colors",
        current
          ? "border-ink bg-ink text-white"
          : "border-line bg-white text-ink hover:border-ink/40",
      )}
    >
      {children}
    </button>
  );
}
