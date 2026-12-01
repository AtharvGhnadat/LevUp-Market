import {
  BookOpen,
  ChevronRight,
  Clock,
  Cpu,
  FileCode2,
  Folder,
  Headphones,
  Layers,
  Link2,
  Lock,
  Wrench,
} from "lucide-react";
import { useCallback, useMemo } from "react";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { cn } from "@/lib/cn";
import { to } from "@/lib/routes";
import {
  disciplineLabel,
  disciplines,
  docTopicLabel,
  docTopics,
  filterHref,
  knowledgeHref,
  readKnowledgeFilters,
  resourceLibraryRoutes,
  type DocTopic,
  type ResourceSummary,
} from "@/resources/model";
import { useResourceSearch } from "@/resources/navigation";
import { loadDocCatalog, searchKnowledge, type DocCatalogEntry } from "@/resources/repository";
import { useResourceQuery } from "@/resources/use-resource-query";
import { ResourceBreadcrumb } from "./ResourceBreadcrumb";
import { ResourceSearchForm } from "./ResourceSearchForm";

const actionLink =
  "inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-volt-text underline-offset-4 hover:underline focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action";

function pickDocIcon(entry: ResourceSummary, topic?: DocTopic) {
  if (topic === "files-formats") return Folder;
  if (topic === "troubleshooting") return Wrench;
  if (topic === "hybrid-integration" || entry.discipline === "hybrid") return Link2;
  if (topic === "hardware-setup" || entry.discipline === "hardware") return Cpu;
  if (topic === "software-environment" || entry.discipline === "software") {
    return entry.title.toLowerCase().includes("dependen") ? Layers : FileCode2;
  }
  return BookOpen;
}

function docTagLabel(entry: ResourceSummary, topic?: DocTopic) {
  if (topic === "files-formats" || topic === "troubleshooting") return docTopicLabel[topic];
  if (entry.discipline) return disciplineLabel[entry.discipline];
  if (topic) return docTopicLabel[topic];
  return "Reference";
}

function EssentialFilesArtwork() {
  return (
    <svg
      viewBox="0 0 80 64"
      aria-hidden="true"
      className="h-14 w-16 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M22 10h22l12 12v30a2 2 0 0 1-2 2H22a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2Z"
        className="fill-white stroke-alloy"
      />
      <path d="M44 10v12h12" className="stroke-alloy" />
      <path d="M28 29h20M28 36h14M28 43h17" className="stroke-muted" />
      <rect x="8" y="22" width="30" height="24" rx="4" className="fill-mineral stroke-alloy" />
      <path d="m19 30-4 4 4 4m8-8 4 4-4 4m-3-9-2 10" className="stroke-volt-text" />
    </svg>
  );
}

export function DocumentationWorkspace() {
  const search = useResourceSearch();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const filters = useMemo(() => readKnowledgeFilters(params, "doc"), [params]);
  const href = resourceLibraryRoutes.doc;
  const showDiscipline = Boolean(filters.discipline || params.get("discipline"));
  const activeDiscipline = filters.discipline ? disciplineLabel[filters.discipline] : null;
  const { term, kind, discipline, page, helpTopic, docTopic } = filters;

  const loadList = useCallback(
    (signal: AbortSignal) =>
      searchKnowledge({ term, kind, discipline, page, helpTopic, docTopic }, signal),
    [term, kind, discipline, page, helpTopic, docTopic],
  );
  const query = useResourceQuery(loadList);
  const catalogQuery = useResourceQuery(loadDocCatalog);

  const result = query.state.status === "ready" ? query.state.value : null;
  const catalog = catalogQuery.state.status === "ready" ? catalogQuery.state.value : null;
  const entries = result?.entries ?? [];

  const catalogBySlug = useMemo(() => {
    const map = new Map<string, DocCatalogEntry>();
    if (catalog) {
      for (const item of catalog.entries) map.set(item.slug, item);
    }
    return map;
  }, [catalog]);

  const essentials = catalog?.essentials ?? [];
  const showEssentials =
    !filters.term &&
    !showDiscipline &&
    !filters.docTopic &&
    filters.page === 1 &&
    essentials.length > 0;

  const topicRows: Array<{ topic: DocTopic | null; label: string; count: number | null }> = [
    { topic: null, label: "All topics", count: catalog ? catalog.totalCount : null },
    ...docTopics.map((topic) => ({
      topic,
      label: docTopicLabel[topic],
      count: catalog ? catalog.topicCounts[topic] : null,
    })),
  ];

  const listHeading = filters.term
    ? "Search results"
    : filters.docTopic
      ? docTopicLabel[filters.docTopic]
      : activeDiscipline
        ? `${activeDiscipline} documentation`
        : "Technical references";

  const documentCount =
    result && !result.more && filters.page === 1
      ? entries.length
      : !filters.term && !activeDiscipline && catalog
        ? filters.docTopic
          ? catalog.topicCounts[filters.docTopic]
          : catalog.totalCount
        : entries.length;

  return (
    <article className="mx-auto w-full max-w-337 px-4 pt-5 pb-12 text-alloy sm:px-6 sm:pt-7 lg:px-8 lg:pb-16">
      <ResourceBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Resources", href: "/resources" },
          { label: "Documentation" },
        ]}
      />

      <header className="mt-1">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-volt-text">
          Technical reference
        </p>
        <h1 className="mt-1.5 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.1] tracking-[-0.02em] text-alloy">
          Documentation
        </h1>
        <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
          Setup references, file formats, and compatibility notes for your engineering projects.
        </p>
        <ResourceSearchForm key={search} path={href} filters={filters} />

        <nav
          aria-label="Documentation disciplines"
          className="mt-3 grid grid-cols-2 divide-x divide-y divide-line overflow-hidden rounded-lg border border-line bg-white sm:grid-cols-4 sm:divide-y-0"
        >
          <ResourceLink
            href={filterHref(href, { ...filters, discipline: null, docTopic: null, page: 1 })}
            aria-current={!filters.discipline ? "true" : undefined}
            className={cn(
              "flex min-h-10 items-center justify-center px-3 py-2 text-center text-sm focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150",
              !filters.discipline
                ? "bg-volt-action font-semibold text-white"
                : "font-medium text-alloy-soft hover:bg-mineral/70 hover:text-alloy",
            )}
          >
            All documentation
          </ResourceLink>
          {disciplines.map((item) => {
            const active = filters.discipline === item;
            return (
              <ResourceLink
                key={item}
                href={filterHref(href, { ...filters, discipline: item, page: 1 })}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex min-h-10 items-center justify-center px-3 py-2 text-center text-sm focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150",
                  active
                    ? "bg-volt-action font-semibold text-white"
                    : "font-medium text-alloy-soft hover:bg-mineral/70 hover:text-alloy",
                )}
              >
                {disciplineLabel[item]}
              </ResourceLink>
            );
          })}
        </nav>
      </header>

      {showDiscipline && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 rounded-lg border border-line bg-white px-3.5 text-sm">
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

      <div className="mt-7 grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <aside className="lg:sticky lg:top-24 lg:col-span-3" aria-label="Documentation topics">
          <h2 className="sr-only lg:not-sr-only lg:mb-3 lg:font-display lg:text-xs lg:font-semibold lg:uppercase lg:tracking-[0.06em] lg:text-muted">
            Topics
          </h2>
          <nav aria-label="Documentation topics" className="lg:border-s lg:border-line">
            <ul className="flex flex-wrap gap-1.5 lg:flex-col lg:gap-0.5">
              {topicRows.map(({ topic, label, count }) => {
                const selected = (filters.docTopic ?? null) === topic;
                const destination = filterHref(href, {
                  ...filters,
                  docTopic: topic,
                  page: 1,
                });
                return (
                  <li key={label} className="min-w-0">
                    <ResourceLink
                      href={destination}
                      aria-current={selected ? "true" : undefined}
                      className={cn(
                        "flex min-h-9 items-center justify-between gap-2 px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150",
                        "rounded-lg border border-line bg-white lg:rounded-none lg:border-0 lg:border-s-2 lg:bg-transparent lg:py-2",
                        selected
                          ? "border-volt-action bg-volt-tint font-semibold text-volt-text lg:border-s-volt-action lg:bg-transparent lg:text-volt-text"
                          : "border-line text-alloy-soft hover:text-alloy lg:border-s-transparent",
                      )}
                    >
                      <span className="truncate">{label}</span>
                      {count !== null && (
                        <span
                          className={cn(
                            "shrink-0 font-mono text-xs tabular-nums",
                            selected ? "text-volt-text" : "text-muted",
                          )}
                        >
                          ({count})
                        </span>
                      )}
                    </ResourceLink>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <div className="min-w-0 lg:col-span-9">
          {showEssentials && (
            <section aria-labelledby="doc-essentials-title" className="mb-8">
              <h2
                id="doc-essentials-title"
                className="font-display text-lg font-bold tracking-tight text-alloy sm:text-xl"
              >
                Start with the essentials
              </h2>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                {essentials.map((item, idx) => (
                  <ResourceLink
                    key={item.slug}
                    href={knowledgeHref(item)}
                    className="group flex items-center gap-4 rounded-xl border border-line bg-white p-4 hover:border-alloy/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150 sm:p-5"
                  >
                    <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line/70 bg-mineral p-1.5">
                      {idx === 0 ? (
                        <img
                          src={to("/workbench/esp32-guide-sketch.png")}
                          alt=""
                          width={1113}
                          height={566}
                          className="h-auto w-full object-contain mix-blend-multiply"
                        />
                      ) : (
                        <EssentialFilesArtwork />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-base font-semibold leading-snug text-alloy group-hover:text-volt-text">
                        {item.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted sm:text-[0.8125rem]">
                        {item.summary}
                      </p>
                    </div>
                    <ChevronRight
                      size={18}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className="shrink-0 text-muted group-hover:translate-x-0.5 group-hover:text-volt-text motion-safe:transition-transform motion-safe:duration-150"
                    />
                  </ResourceLink>
                ))}
              </div>
            </section>
          )}

          <section aria-label="Resource results" className={cn(activeDiscipline && "min-h-60")}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3">
              <h2 className="font-display text-lg font-bold tracking-tight text-alloy sm:text-xl">
                {listHeading}
              </h2>
              {result && (
                <span className="font-mono text-xs text-muted tabular-nums">
                  {documentCount} {documentCount === 1 ? "document" : "documents"}
                </span>
              )}
            </div>

            {query.state.status === "loading" && (
              <>
                <p role="status" className="text-sm text-muted">
                  {activeDiscipline
                    ? `Loading ${activeDiscipline.toLowerCase()} resources…`
                    : "Searching resources…"}
                </p>
                {activeDiscipline && (
                  <div
                    aria-hidden="true"
                    className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white"
                  >
                    {[0, 1].map((row) => (
                      <div key={row} className="grid min-h-16 content-center gap-2 px-4 py-3">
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
                className="rounded-xl border border-line bg-white p-4 text-sm text-volt-text"
              >
                <p>{query.state.message}</p>
                <button className={actionLink + " mt-1"} type="button" onClick={query.retry}>
                  Try again
                </button>
              </div>
            )}

            {result && (
              <>
                {result.local && <p className="mb-2 text-xs text-muted">Local preview content</p>}
                {entries.length ? (
                  <>
                    <p role="status" className="sr-only">
                      {entries.length} {entries.length === 1 ? "resource" : "resources"} on this
                      page.
                    </p>
                    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
                      {entries.map((entry) => {
                        const meta = catalogBySlug.get(entry.slug);
                        const topic = meta?.topic;
                        const Icon = pickDocIcon(entry, topic);
                        const tag = docTagLabel(entry, topic);
                        const readingMinutes = meta?.readingMinutes ?? null;
                        return (
                          <li key={knowledgeHref(entry)}>
                            <ResourceLink
                              href={knowledgeHref(entry)}
                              className="group flex flex-col gap-3 px-4 py-3.5 hover:bg-mineral/45 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4"
                            >
                              <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-line/80 bg-mineral/70 text-alloy">
                                  <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <strong className="block font-display text-sm font-semibold leading-snug text-alloy wrap-anywhere group-hover:text-volt-text sm:text-[0.9375rem]">
                                    {entry.title}
                                  </strong>
                                  <span className="mt-0.5 block text-xs leading-relaxed text-muted wrap-anywhere sm:text-[0.8125rem]">
                                    {entry.summary}
                                  </span>
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-3 ps-13.5 sm:shrink-0 sm:ps-0">
                                <span className="rounded-md border border-line bg-mineral px-2.5 py-0.5 text-xs font-medium text-alloy-soft whitespace-nowrap">
                                  {tag}
                                </span>
                                <div className="flex items-center gap-3">
                                  {readingMinutes !== null && (
                                    <span className="inline-flex items-center gap-1 text-xs text-muted tabular-nums whitespace-nowrap">
                                      <Clock size={13} strokeWidth={1.5} aria-hidden="true" />
                                      <span>{readingMinutes} min read</span>
                                    </span>
                                  )}
                                  <ChevronRight
                                    size={17}
                                    strokeWidth={1.5}
                                    aria-hidden="true"
                                    className="shrink-0 text-muted group-hover:translate-x-0.5 group-hover:text-volt-text motion-safe:transition-transform motion-safe:duration-150"
                                  />
                                </div>
                              </div>
                            </ResourceLink>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : (
                  <p
                    role="status"
                    className="rounded-xl border border-line bg-white p-4 text-sm text-muted"
                  >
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

          <aside
            aria-label="Protected deliverables and support"
            className="mt-7 flex flex-col gap-3 rounded-xl border border-line bg-mineral-deep/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-volt-tint text-volt-text">
                <Lock size={16} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <p className="text-xs leading-relaxed text-alloy-soft sm:text-sm">
                Purchased engineering files are available securely in{" "}
                <a
                  href={to("/dashboard/projects")}
                  className="font-semibold text-volt-text underline underline-offset-4 hover:text-volt-action-hover focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
                >
                  your account
                </a>{" "}
                after order verification.
              </p>
            </div>
            <ResourceLink
              href="/resources/support"
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 text-xs font-semibold text-alloy hover:border-alloy/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150 sm:text-sm"
            >
              <Headphones size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Contact technical support</span>
            </ResourceLink>
          </aside>
        </div>
      </div>
    </article>
  );
}
