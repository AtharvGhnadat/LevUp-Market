import { ArrowRight } from "lucide-react";
import { loadPublishedCatalog } from "@/catalog/catalog-repository";
import { emptyCatalogFilters, filterCatalog, publishedProjectPath } from "@/catalog/catalog-state";
import { useCatalogQuery } from "@/catalog/use-catalog-query";
import { formatExactPrice } from "@/lib/format";
import { to } from "@/lib/routes";

export function SearchResults({ query }: { query: string }) {
  const { state, retry } = useCatalogQuery(loadPublishedCatalog);

  if (state.status === "loading") {
    return (
      <p role="status" className="px-4 py-3 text-sm text-muted">
        Searching projects…
      </p>
    );
  }

  if (state.status === "error") {
    return (
      <div className="flex flex-wrap items-center gap-x-3 px-4 py-3 text-sm">
        <p role="status" className="text-muted">
          Project suggestions are temporarily unavailable.
        </p>
        <button
          type="button"
          onClick={retry}
          className="min-h-11 font-medium text-volt-text hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  const results = filterCatalog(state.data, { ...emptyCatalogFilters, query }).slice(0, 6);
  if (!results.length) {
    return (
      <div className="px-4 py-3">
        <p role="status" className="text-sm font-medium text-alloy wrap-anywhere">
          No listings match “{query}”.
        </p>
        <a
          href={to("/custom-project")}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-volt-text hover:underline"
        >
          Request a custom project
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
        </a>
      </div>
    );
  }

  return (
    <>
      <p role="status" className="sr-only">
        {results.length} project {results.length === 1 ? "suggestion" : "suggestions"}
      </p>
      <ul aria-label="Matching projects" className="space-y-1 p-2">
        {results.map((project) => (
          <li key={project.slug}>
            <a
              href={to(publishedProjectPath(project.slug))}
              className="nav-panel-link justify-between gap-3"
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium wrap-anywhere">{project.title}</span>
                <span className="mt-0.5 block text-xs text-muted">{project.categoryLabel}</span>
              </span>
              {project.startingPrice !== null && (
                <span className="shrink-0 text-sm font-medium tabular-nums">
                  {project.preview ? "Test " : ""}
                  {formatExactPrice(project.startingPrice)}
                </span>
              )}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
