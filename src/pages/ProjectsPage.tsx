import { ArrowRight, Grid2X2, List, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { loadPublishedCatalog } from "@/catalog/catalog-repository";
import { readCatalogPosition, rememberCatalogPosition } from "@/catalog/catalog-position";
import {
  activeFilterCount,
  catalogUrlParams,
  emptyCatalogFilters,
  filterCatalog,
  hasCatalogFilters,
  parseCatalogUrl,
  sortCatalog,
  type CatalogFilters,
  type CatalogSortValue,
} from "@/catalog/catalog-state";
import { catalogOptions } from "@/catalog/filter-options";
import { useCatalogQuery } from "@/catalog/use-catalog-query";
import { ActiveFilterChips } from "@/components/catalog/ActiveFilterChips";
import { CatalogFilterPanel } from "@/components/catalog/CatalogFilterPanel";
import { CatalogPagination } from "@/components/catalog/CatalogPagination";
import { CatalogProjectCard } from "@/components/catalog/CatalogProjectCard";
import { CatalogLoadingState, CatalogStatus } from "@/components/catalog/CatalogStates";
import { MobileFilterDrawer } from "@/components/catalog/MobileFilterDrawer";
import { to } from "@/lib/routes";
import "./projects.css";

const PAGE_SIZE = 6;

export function ProjectsPage() {
  const [initial] = useState(() => parseCatalogUrl(window.location.search));
  const [filters, setFilters] = useState(initial.filters);
  const [search, setSearch] = useState(initial.filters.query);
  const [sort, setSort] = useState(initial.sort);
  const [page, setPage] = useState(initial.page);
  const [view, setView] = useState(initial.view);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const [initialPosition] = useState(readCatalogPosition);
  const pendingPosition = useRef(initialPosition);
  const { state, retry } = useCatalogQuery(loadPublishedCatalog);
  const projects = state.status === "ready" ? state.data : null;
  const preview = projects?.[0]?.preview;
  const available = Boolean(projects?.length);
  const showFilterRail = available || state.status === "loading";
  const options = useMemo(() => catalogOptions(projects ?? [], filters), [projects, filters]);
  const matches = useMemo(
    () => sortCatalog(filterCatalog(projects ?? [], filters), sort),
    [projects, filters, sort],
  );
  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageProjects = matches.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const filterCount = activeFilterCount(filters);

  useLayoutEffect(() => {
    const header = document.querySelector(".market-header");
    const shell = shellRef.current;
    if (!header || !shell) return;
    const measure = () => {
      shell.style.setProperty(
        "--catalog-header-height",
        `${header.getBoundingClientRect().height}px`,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const oldTitle = document.title;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const oldDescription = description?.content;
    document.title = "Engineering Projects | LevUp Projects";
    if (description)
      description.content =
        "Browse the LevUp engineering project catalog by category, delivery, technology and price.";
    return () => {
      document.title = oldTitle;
      if (description && oldDescription !== undefined) description.content = oldDescription;
    };
  }, []);

  useEffect(() => {
    if (search === filters.query) return;
    const timer = window.setTimeout(() => {
      setFilters((current) => ({ ...current, query: search }));
      setPage(1);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [search, filters.query]);

  useEffect(() => {
    if (state.status !== "ready") return;
    const query = catalogUrlParams(filters, sort, currentPage, view).toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${to("/projects")}${query ? `?${query}` : ""}`,
    );
  }, [state.status, filters, sort, currentPage, view]);

  useLayoutEffect(() => {
    if (state.status === "loading") return;
    const position = pendingPosition.current;
    const results = resultsRef.current;
    pendingPosition.current = null;
    if (state.status === "ready" && position && results) {
      window.scrollTo({ top: position.pageScroll, behavior: "instant" });
      results.scrollTo({ top: position.resultsScroll, behavior: "instant" });
      results
        .querySelector<HTMLAnchorElement>(
          `[data-project-slug="${CSS.escape(position.slug)}"] .catalog-card__title-link`,
        )
        ?.focus({ preventScroll: true });
    } else {
      results?.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [filters, sort, currentPage, view, state.status]);

  function updateFilters(next: CatalogFilters) {
    setFilters(next);
    setPage(1);
  }

  function resetFilters() {
    updateFilters({ ...emptyCatalogFilters, query: filters.query });
  }

  function clearSearchAndFilters() {
    setSearch("");
    updateFilters(emptyCatalogFilters);
  }

  function removeFilter(key: keyof CatalogFilters, value: string) {
    if (key === "query") return;
    const current = filters[key];
    const next = Array.isArray(current)
      ? current.filter((item) => item !== value)
      : key === "customization"
        ? null
        : "";
    updateFilters({ ...filters, [key]: next });
  }

  function changePage(next: number) {
    const results = resultsRef.current;
    setPage(next);
    results?.focus({ preventScroll: true });
    if (results && getComputedStyle(results).overflowY === "visible") {
      results.scrollIntoView({ block: "start" });
    }
  }

  return (
    <div className="bg-mineral text-alloy">
      <div ref={shellRef} className="catalog-shell">
        <div className="catalog-browse">
          <header className="shrink-0 py-5 sm:py-6">
            <div className="catalog-intro relative ps-4 sm:ps-5">
              <h1 className="font-display text-3xl leading-tight font-extrabold tracking-tight sm:text-[2.125rem]">
                Engineering projects
              </h1>
              <p className="mt-1.5 max-w-xl text-[0.9375rem] leading-relaxed text-muted">
                {preview
                  ? "Local catalog preview. Browse sample projects and place test orders."
                  : "Browse documented builds and compare the technologies, delivery options and prices that fit your project."}
              </p>
            </div>
          </header>

          <section aria-label="Project catalog" className="catalog-section pb-6 sm:pb-8">
            <div
              className={
                showFilterRail ? "catalog-layout catalog-layout--panels" : "catalog-layout"
              }
            >
              {showFilterRail && (
                <aside
                  aria-label="Catalog filters"
                  className="catalog-filter-rail hidden min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-white lg:flex"
                >
                  <div className="catalog-filter-head flex shrink-0 items-center justify-between gap-2 border-b border-line bg-mineral/70 px-3 sm:px-4">
                    <h2 className="flex items-center gap-2 font-display text-sm font-extrabold">
                      <SlidersHorizontal
                        aria-hidden="true"
                        className="size-4 shrink-0 text-copper-ink"
                      />
                      Filters
                      {filterCount > 0 && (
                        <span aria-hidden="true" className="text-xs text-muted">
                          ({filterCount})
                        </span>
                      )}
                    </h2>
                    <button
                      type="button"
                      onClick={resetFilters}
                      disabled={!filterCount}
                      className="min-h-13 shrink-0 text-xs font-semibold text-copper-ink hover:underline disabled:text-muted disabled:opacity-60"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="catalog-filter-scroll min-h-0 px-2 py-2">
                    {state.status === "loading" ? (
                      <div
                        aria-hidden="true"
                        className="space-y-4 px-3 py-2 motion-safe:animate-pulse"
                      >
                        <div className="h-3 w-1/3 rounded bg-mineral-deep" />
                        <div className="h-3 w-3/4 rounded bg-mineral-deep" />
                        <div className="h-3 w-3/5 rounded bg-mineral-deep" />
                        <div className="h-3 w-2/3 rounded bg-mineral-deep" />
                      </div>
                    ) : (
                      <CatalogFilterPanel
                        filters={filters}
                        options={options}
                        onChange={updateFilters}
                      />
                    )}
                  </div>
                </aside>
              )}
              <div className="catalog-listing min-w-0">
                <div className="catalog-tools">
                  <div className="catalog-toolbar">
                    <form
                      role="search"
                      aria-label="Project catalog search"
                      className="catalog-search relative min-w-0"
                      onSubmit={(event) => {
                        event.preventDefault();
                        updateFilters({ ...filters, query: search });
                      }}
                    >
                      <label htmlFor="catalog-search" className="sr-only">
                        Search the project catalog
                      </label>
                      <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
                      />
                      <input
                        id="catalog-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search the catalog"
                        className="h-11 w-full rounded-md border border-alloy/25 bg-white pr-11 pl-9 text-base placeholder:text-muted [&::-webkit-search-cancel-button]:hidden lg:text-sm"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearch("");
                            updateFilters({ ...filters, query: "" });
                          }}
                          aria-label="Clear catalog search"
                          className="absolute inset-e-0 top-0 grid size-11 place-items-center rounded-e-md text-muted hover:text-alloy"
                        >
                          <X aria-hidden="true" className="size-4" />
                        </button>
                      )}
                    </form>

                    <p
                      className="catalog-count min-w-0 text-sm font-medium text-muted tabular-nums"
                      role="status"
                    >
                      {state.status === "loading"
                        ? "Loading projects…"
                        : state.status === "ready"
                          ? `${matches.length} ${matches.length === 1 ? "project" : "projects"}`
                          : "Catalog unavailable"}
                    </p>

                    <div className="catalog-controls">
                      {available && (
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          aria-label="Filters"
                          aria-description={
                            filterCount
                              ? `${filterCount} active ${filterCount === 1 ? "filter" : "filters"}`
                              : undefined
                          }
                          aria-controls="catalog-filter-drawer"
                          onClick={() => setDrawerOpen(true)}
                          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-alloy/25 bg-white px-2.5 text-sm font-semibold hover:border-alloy/50 motion-safe:transition-colors lg:hidden"
                        >
                          <SlidersHorizontal aria-hidden="true" className="size-4 shrink-0" />
                          Filters
                          {filterCount > 0 && (
                            <span aria-hidden="true" className="rounded-sm bg-mineral px-1 text-xs">
                              {filterCount}
                            </span>
                          )}
                        </button>
                      )}
                      <select
                        value={sort}
                        aria-label="Sort projects"
                        disabled={!available}
                        onChange={(event) => {
                          setSort(event.target.value as CatalogSortValue);
                          setPage(1);
                        }}
                        className="catalog-sort h-11 min-w-0 rounded-md border border-alloy/25 bg-white px-2 text-base disabled:opacity-55 lg:text-sm"
                      >
                        <option value="recommended">Catalog order</option>
                        <option value="newest">Newest</option>
                        <option value="price-asc">Lowest price</option>
                        <option value="price-desc">Highest price</option>
                        <option value="name">Name A–Z</option>
                      </select>
                      <div
                        role="group"
                        aria-label="Project view"
                        className="flex rounded-md border border-alloy/25 bg-white p-0.5"
                      >
                        {(
                          [
                            { key: "grid", icon: Grid2X2, label: "Grid view" },
                            { key: "list", icon: List, label: "List view" },
                          ] as const
                        ).map(({ key, icon: Icon, label }) => (
                          <button
                            key={key}
                            type="button"
                            aria-label={label}
                            aria-pressed={view === key}
                            disabled={!available}
                            onClick={() => setView(key)}
                            className="grid size-10 place-items-center rounded-sm text-alloy hover:bg-mineral aria-pressed:bg-alloy aria-pressed:text-white disabled:opacity-55 motion-safe:transition-colors"
                          >
                            <Icon aria-hidden="true" className="size-4" />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  {filterCount > 0 && (
                    <div className="catalog-active-filters mt-2.5">
                      <ActiveFilterChips
                        filters={filters}
                        options={options}
                        onRemove={removeFilter}
                        onClear={resetFilters}
                      />
                    </div>
                  )}
                </div>
                <div
                  ref={resultsRef}
                  role="group"
                  aria-label="Catalog results"
                  tabIndex={0}
                  className="catalog-results-pane min-w-0"
                >
                  {state.status === "loading" ? (
                    <CatalogLoadingState view={view} />
                  ) : state.status === "error" ? (
                    <CatalogStatus kind="error" onAction={retry} />
                  ) : !pageProjects.length ? (
                    <CatalogStatus
                      kind={available && hasCatalogFilters(filters) ? "filtered" : "empty"}
                      onAction={clearSearchAndFilters}
                    />
                  ) : (
                    <ul
                      className={`catalog-results ${view === "grid" ? "catalog-grid" : "catalog-list"}`}
                      aria-label="Projects"
                    >
                      {pageProjects.map((project) => (
                        <li key={project.id} data-project-slug={project.slug} className="min-w-0">
                          <CatalogProjectCard
                            project={project}
                            published
                            onOpen={(event) => {
                              if (
                                event.button === 0 &&
                                !event.metaKey &&
                                !event.ctrlKey &&
                                !event.shiftKey &&
                                !event.altKey
                              ) {
                                rememberCatalogPosition(project.slug, resultsRef.current);
                              }
                            }}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <CatalogPagination
                  page={currentPage}
                  pageCount={pageCount}
                  pageStart={(currentPage - 1) * PAGE_SIZE + 1}
                  pageEnd={Math.min(currentPage * PAGE_SIZE, matches.length)}
                  total={matches.length}
                  onPageChange={changePage}
                />
              </div>
            </div>
          </section>
        </div>

        <section className="pb-7 sm:pb-10" aria-labelledby="catalog-custom-title">
          <div className="flex flex-col items-start gap-4 rounded-lg border-s-4 border-volt bg-alloy p-4 text-mineral sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2
                id="catalog-custom-title"
                className="font-display text-xl leading-tight font-extrabold tracking-tight sm:text-2xl"
              >
                Can&apos;t find the right engineering project?
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-mineral/85">
                Share your requirements with our team to explore a custom development solution.
              </p>
            </div>
            <a
              href={to("/custom-project")}
              className="inline-flex min-h-11 max-w-full shrink-0 items-center gap-2 rounded-md bg-mineral px-4 py-2 text-sm font-semibold text-alloy hover:bg-white motion-safe:transition-colors motion-safe:duration-150"
            >
              Request a Custom Project{" "}
              <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-copper-ink" />
            </a>
          </div>
        </section>
      </div>

      <MobileFilterDrawer
        open={drawerOpen}
        filters={filters}
        options={options}
        resultsCount={matches.length}
        onChange={updateFilters}
        onClear={resetFilters}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
