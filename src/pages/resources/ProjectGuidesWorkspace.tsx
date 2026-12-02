import { ArrowRight, ChevronRight, Clock } from "lucide-react";
import { useCallback, useMemo } from "react";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { cn } from "@/lib/cn";
import { to } from "@/lib/routes";
import {
  disciplineLabel,
  filterHref,
  guideTopicLabel,
  guideTopics,
  knowledgeHref,
  readKnowledgeFilters,
  resourceLibraryRoutes,
  type GuideTopic,
} from "@/resources/model";
import { useResourceSearch } from "@/resources/navigation";
import { loadGuideCatalog, searchKnowledge, type GuideCatalogEntry } from "@/resources/repository";
import { useResourceQuery } from "@/resources/use-resource-query";
import { ResourceBreadcrumb } from "./ResourceBreadcrumb";
import { ResourceSearchForm } from "./ResourceSearchForm";

const actionLink =
  "inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-volt-text underline-offset-4 hover:underline focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action";

export function ProjectGuidesWorkspace() {
  const search = useResourceSearch();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const filters = useMemo(() => readKnowledgeFilters(params, "guide"), [params]);
  const href = resourceLibraryRoutes.guide;
  const showDiscipline = filters.discipline || Boolean(params.get("discipline"));
  const activeDiscipline = filters.discipline ? disciplineLabel[filters.discipline] : null;
  const { term, kind, discipline, page, helpTopic, guideTopic } = filters;

  const loadList = useCallback(
    (signal: AbortSignal) =>
      searchKnowledge({ term, kind, discipline, page, helpTopic, guideTopic }, signal),
    [term, kind, discipline, page, helpTopic, guideTopic],
  );
  const query = useResourceQuery(loadList);
  const catalogQuery = useResourceQuery(loadGuideCatalog);

  const result = query.state.status === "ready" ? query.state.value : null;
  const catalog = catalogQuery.state.status === "ready" ? catalogQuery.state.value : null;
  const entries = result?.entries ?? [];

  const catalogBySlug = useMemo(() => {
    const map = new Map<string, GuideCatalogEntry>();
    if (catalog) {
      for (const item of catalog.entries) map.set(item.slug, item);
    }
    return map;
  }, [catalog]);

  const showSpotlight =
    !filters.term &&
    !showDiscipline &&
    !filters.guideTopic &&
    filters.page === 1 &&
    Boolean(catalog?.spotlight);
  const spotlight = catalog?.spotlight ?? null;

  const topicRows: Array<{ topic: GuideTopic | null; label: string; count: number | null }> = [
    { topic: null, label: "All guides", count: catalog ? catalog.totalCount : null },
    ...guideTopics.map((topic) => ({
      topic,
      label: guideTopicLabel[topic],
      count: catalog ? catalog.topicCounts[topic] : null,
    })),
  ];

  const listHeading = filters.term
    ? "Search results"
    : filters.guideTopic
      ? guideTopicLabel[filters.guideTopic]
      : activeDiscipline
        ? `${activeDiscipline} guides`
        : "All guides";

  const articleCount =
    result && !result.more && filters.page === 1
      ? entries.length
      : !filters.term && !activeDiscipline && catalog
        ? filters.guideTopic
          ? catalog.topicCounts[filters.guideTopic]
          : catalog.totalCount
        : entries.length;

  return (
    <article className="mx-auto w-full max-w-337 px-4 pt-5 pb-12 text-alloy sm:px-6 sm:pt-7 lg:px-8 lg:pb-16">
      <ResourceBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Resources", href: "/resources" },
          { label: "Project Guides" },
        ]}
      />

      <header className="mt-1">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-volt-text">
          Resources / Project Guides
        </p>
        <h1 className="mt-1.5 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.02em] text-alloy">
          Project Guides
        </h1>
        <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
          Straightforward help for choosing, buying and setting up your projects.
        </p>
        <ResourceSearchForm key={search} path={href} filters={filters} />
      </header>

      {showDiscipline && (
        <div className="mb-4 flex flex-wrap items-center gap-x-3 rounded-lg border border-line bg-white px-3.5 text-sm">
          <p role="status" className="py-2 text-alloy">
            {filters.discipline ? (
              <>
                Discipline <strong className="ms-1">{disciplineLabel[filters.discipline]}</strong>
              </>
            ) : (
              "That discipline is unavailable. Showing all disciplines."
            )}
          </p>
          <ResourceLink
            className={actionLink + " min-h-11 underline"}
            href={filterHref(href, { ...filters, discipline: null, page: 1 })}
            onClick={(event) => {
              if (
                !event.button &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey
              ) {
                requestAnimationFrame(() =>
                  document.getElementById("resource-query")?.focus({ preventScroll: true }),
                );
              }
            }}
          >
            Clear discipline filter
          </ResourceLink>
        </div>
      )}

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <aside className="lg:sticky lg:top-24 lg:col-span-3" aria-label="Guide topics">
          <h2 className="font-display text-base font-bold tracking-tight text-alloy">
            Browse topics
          </h2>
          <nav aria-label="Browse topics" className="mt-3">
            <ul className="flex flex-wrap gap-1.5 lg:flex-col lg:gap-1">
              {topicRows.map(({ topic, label, count }) => {
                const selected = (filters.guideTopic ?? null) === topic;
                const destination = filterHref(href, {
                  ...filters,
                  guideTopic: topic,
                  page: 1,
                });
                return (
                  <li key={label} className="min-w-0">
                    <ResourceLink
                      href={destination}
                      aria-current={selected ? "true" : undefined}
                      className={cn(
                        "flex min-h-10 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150",
                        selected
                          ? "bg-volt-tint font-semibold text-alloy"
                          : "border border-line bg-white/75 text-alloy-soft hover:bg-white hover:text-alloy lg:border-transparent lg:bg-transparent",
                      )}
                    >
                      <span className="truncate">{label}</span>
                      {count !== null && (
                        <span
                          className={cn(
                            "shrink-0 font-mono text-xs tabular-nums",
                            selected ? "font-semibold text-volt-text" : "text-muted",
                          )}
                        >
                          {count}
                        </span>
                      )}
                    </ResourceLink>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-6 hidden border-t border-line pt-5 lg:block">
            <p className="text-sm text-muted">Need help?</p>
            <ResourceLink
              href="/resources/support"
              className="mt-1 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-volt-text underline underline-offset-4 hover:text-volt-action-hover focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
            >
              <span>Contact support</span>
              <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
            </ResourceLink>
          </div>
        </aside>

        <div className="min-w-0 lg:col-span-9">
          {showSpotlight && spotlight && (
            <section
              aria-labelledby="guide-spotlight-title"
              className="mb-8 rounded-xl border border-volt/20 bg-volt-tint px-5 py-5 sm:px-7 sm:py-6"
            >
              <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_14rem] lg:grid-cols-[minmax(0,1fr)_16.5rem]">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-volt-text">
                    Start here
                  </p>
                  <h2
                    id="guide-spotlight-title"
                    className="mt-1.5 font-display text-xl font-bold leading-snug tracking-[-0.015em] text-alloy sm:text-[1.375rem]"
                  >
                    {spotlight.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-alloy-soft">
                    {spotlight.summary}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted">
                    {spotlight.readingMinutes !== null && (
                      <span className="inline-flex items-center gap-1.5 tabular-nums text-alloy-soft">
                        <Clock size={14} strokeWidth={1.5} aria-hidden="true" />
                        <span>{spotlight.readingMinutes} min read</span>
                      </span>
                    )}
                    {spotlight.readingMinutes !== null && (
                      <span aria-hidden="true" className="text-line">
                        |
                      </span>
                    )}
                    <ResourceLink
                      href={knowledgeHref(spotlight)}
                      className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-volt-text underline underline-offset-4 hover:text-volt-action-hover focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
                    >
                      <span>Read guide</span>
                      <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                    </ResourceLink>
                  </div>
                </div>
                <div className="hidden items-center justify-end sm:flex">
                  <img
                    src={to("/workbench/esp32-guide-sketch.png")}
                    alt="Technical sketch of an ESP32 board and ultrasonic sensor"
                    width={1113}
                    height={566}
                    loading="eager"
                    decoding="async"
                    className="h-auto w-full max-w-[16rem] object-contain mix-blend-multiply select-none"
                  />
                </div>
              </div>
            </section>
          )}

          <section aria-label="Resource results" className={cn(activeDiscipline && "min-h-60")}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
              <h2 className="font-display text-lg font-bold tracking-tight text-alloy sm:text-xl">
                {listHeading}
              </h2>
              {result && (
                <span className="font-mono text-xs text-muted tabular-nums">
                  {articleCount} {articleCount === 1 ? "article" : "articles"}
                </span>
              )}
            </div>

            {query.state.status === "loading" && (
              <>
                <p role="status" className="mt-3 text-sm text-muted">
                  {activeDiscipline
                    ? `Loading ${activeDiscipline.toLowerCase()} resources…`
                    : "Searching resources…"}
                </p>
                {activeDiscipline && (
                  <div aria-hidden="true" className="mt-2 divide-y divide-line">
                    {[0, 1].map((row) => (
                      <div key={row} className="grid min-h-16 content-center gap-2 py-3">
                        <div className="h-3.5 w-1/2 rounded-xs bg-mineral-deep" />
                        <div className="h-2.5 w-3/4 rounded-xs bg-mineral-deep" />
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {query.state.status === "error" && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-line bg-white p-4 text-sm text-volt-text"
              >
                <p>{query.state.message}</p>
                <button className={actionLink + " mt-1"} type="button" onClick={query.retry}>
                  Try again
                </button>
              </div>
            )}

            {result && (
              <>
                {result.local && <p className="mt-2 text-xs text-muted">Local preview content</p>}
                {entries.length ? (
                  <>
                    <p role="status" className="sr-only">
                      {entries.length} {entries.length === 1 ? "resource" : "resources"} on this
                      page.
                    </p>
                    <ul className="divide-y divide-line border-b border-line">
                      {entries.map((entry) => {
                        const meta = catalogBySlug.get(entry.slug);
                        const topicLabel = meta ? guideTopicLabel[meta.topic] : "Guide";
                        const disciplineText = entry.discipline
                          ? disciplineLabel[entry.discipline]
                          : null;
                        const readingMinutes = meta?.readingMinutes ?? null;
                        return (
                          <li key={knowledgeHref(entry)}>
                            <ResourceLink
                              href={knowledgeHref(entry)}
                              className="group -mx-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-lg px-2 py-4 hover:bg-white/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150 sm:py-5"
                            >
                              <span className="min-w-0">
                                <strong className="block font-display text-base font-semibold leading-snug text-alloy wrap-anywhere group-hover:text-volt-text">
                                  {entry.title}
                                </strong>
                                <span className="mt-1 block text-sm leading-relaxed text-muted wrap-anywhere">
                                  {entry.summary}
                                </span>
                                <span className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                                  <span>
                                    {topicLabel}
                                    {disciplineText ? ` · ${disciplineText}` : ""}
                                  </span>
                                  {readingMinutes !== null && (
                                    <>
                                      <span aria-hidden="true" className="text-line">
                                        |
                                      </span>
                                      <span className="inline-flex items-center gap-1 tabular-nums">
                                        <Clock size={13} strokeWidth={1.5} aria-hidden="true" />
                                        <span>{readingMinutes} min read</span>
                                      </span>
                                    </>
                                  )}
                                </span>
                              </span>
                              <ChevronRight
                                size={18}
                                strokeWidth={1.5}
                                aria-hidden="true"
                                className="shrink-0 text-muted group-hover:translate-x-0.5 group-hover:text-volt-text motion-safe:transition-transform motion-safe:duration-150"
                              />
                            </ResourceLink>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : (
                  <p role="status" className="mt-4 text-sm text-muted">
                    {activeDiscipline
                      ? `No published ${activeDiscipline.toLowerCase()} resources match. Try another term or clear the discipline filter.`
                      : "No resources match. Try another term or clear the topic filter."}
                  </p>
                )}

                {(page > 1 || result.more) && (
                  <nav
                    aria-label="Resource pages"
                    className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2"
                  >
                    {page > 1 && (
                      <ResourceLink
                        className={actionLink}
                        href={filterHref(href, { ...filters, page: page - 1 })}
                      >
                        Previous page
                      </ResourceLink>
                    )}
                    <span className="text-sm text-muted tabular-nums">Page {page}</span>
                    {result.more && (
                      <ResourceLink
                        className={actionLink}
                        href={filterHref(href, { ...filters, page: page + 1 })}
                      >
                        Next page
                      </ResourceLink>
                    )}
                  </nav>
                )}
              </>
            )}
          </section>

          <div className="mt-8 border-t border-line pt-5 lg:hidden">
            <p className="text-sm text-muted">Need help?</p>
            <ResourceLink
              href="/resources/support"
              className="mt-1 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-volt-text underline underline-offset-4 hover:text-volt-action-hover focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
            >
              <span>Contact support</span>
              <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
            </ResourceLink>
          </div>
        </div>
      </div>
    </article>
  );
}
