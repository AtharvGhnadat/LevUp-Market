import {
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  CheckSquare,
  ChevronDown,
  FileText,
  Headphones,
  ShoppingCart,
  UserCheck,
  Wrench,
} from "lucide-react";
import { useCallback, useId, useMemo, useState } from "react";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { cn } from "@/lib/cn";
import { to } from "@/lib/routes";
import {
  filterHref,
  helpTopicLabel,
  helpTopics,
  knowledgeHref,
  readKnowledgeFilters,
  resourceLibraryRoutes,
  ticketPath,
  type HelpTopic,
  type ResourceSummary,
} from "@/resources/model";
import { useResourceSearch } from "@/resources/navigation";
import {
  loadHelpCatalog,
  resolveHelpTopic,
  searchKnowledge,
  type HelpCatalogEntry,
} from "@/resources/repository";
import { useResourceQuery } from "@/resources/use-resource-query";
import { ResourceBreadcrumb } from "./ResourceBreadcrumb";
import { ResourceSearchForm } from "./ResourceSearchForm";

const triageCategories = [
  {
    topic: "purchases" as const,
    title: "Orders & payments",
    description: "Order status, package scope, payments, and invoices",
    icon: ShoppingCart,
  },
  {
    topic: "files" as const,
    title: "Downloads & files",
    description: "Access project files, expiring links, and formats",
    icon: ArrowDownToLine,
  },
  {
    topic: "account" as const,
    title: "Account & access",
    description: "Sign-in recovery, settings, and purchase access",
    icon: UserCheck,
  },
  {
    topic: "technical" as const,
    title: "Technical help",
    description: "Project setup, build errors, and engineer support",
    icon: Wrench,
  },
] as const;

const topicShortLabel: Record<HelpTopic, string> = {
  purchases: "Orders",
  files: "Downloads",
  delivery: "Delivery",
  changes: "Changes",
  account: "Account",
  technical: "Technical",
};

const topicContextActions: Record<HelpTopic, { label: string; href: string; clientSide: boolean }> =
  {
    purchases: { label: "View my orders", href: "/dashboard/orders", clientSide: false },
    files: { label: "Open my projects", href: "/dashboard/projects", clientSide: false },
    delivery: { label: "Track hardware order", href: "/dashboard/orders", clientSide: false },
    changes: {
      label: "Request modification",
      href: "/resources/support?topic=custom",
      clientSide: true,
    },
    technical: { label: "Open technical ticket", href: "/resources/support", clientSide: true },
    account: { label: "Account settings", href: "/account/profile", clientSide: false },
  };

const helpfulResources = [
  { label: "Project Guides", href: resourceLibraryRoutes.guide, icon: BookOpen },
  { label: "Documentation", href: resourceLibraryRoutes.doc, icon: FileText },
] as const;

const initialFaqLimit = 6;

const inlineActionLink =
  "inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-volt-text underline-offset-4 hover:underline focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action";

function FaqAccordionRow({
  entry,
  topic,
  body,
  readingMinutes,
  open,
  showSummary,
  showTopicTag,
  onToggle,
}: {
  entry: ResourceSummary;
  topic: HelpTopic;
  body: string;
  readingMinutes: number | null;
  open: boolean;
  showSummary: boolean;
  showTopicTag: boolean;
  onToggle: () => void;
}) {
  const id = useId();
  const triggerId = id + "-trigger";
  const panelId = id + "-answer";
  const contextAction = topicContextActions[topic];
  const paragraphs = body.split(/\n\s*\n/).filter(Boolean);

  return (
    <li className="min-w-0">
      <h3 className="font-display">
        <button
          id={triggerId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className={cn(
            "flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 px-4 py-3.5 text-start transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-mineral/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-volt-action sm:px-5 sm:py-4",
            open && "bg-mineral/35",
          )}
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[0.9375rem] font-semibold leading-snug text-alloy wrap-anywhere">
              {entry.title}
            </span>
            {showSummary && (
              <span className="mt-1 block font-sans text-xs leading-relaxed font-normal text-muted wrap-anywhere sm:text-[0.8125rem]">
                {entry.summary}
              </span>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-3">
            {showTopicTag && (
              <span className="hidden rounded-md border border-line bg-mineral px-2.5 py-0.5 text-xs font-medium text-alloy-soft sm:inline-block">
                {topicShortLabel[topic]}
              </span>
            )}
            <ChevronDown
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
              className={cn(
                "shrink-0 text-muted transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
                open && "rotate-180 text-alloy",
              )}
            />
          </span>
        </button>
      </h3>
      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        hidden={!open}
        className="border-t border-line/70 border-s-2 border-s-volt-action bg-mineral/30 px-4 py-4 sm:px-5"
      >
        <div className="max-w-3xl space-y-2.5 text-sm leading-relaxed text-alloy-soft wrap-anywhere">
          {paragraphs.map((paragraph, index) => (
            <p className="whitespace-pre-line" key={index}>
              {paragraph}
            </p>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line/60 pt-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <ResourceLink
              href={knowledgeHref(entry)}
              className={inlineActionLink}
              aria-label={`Read full article: ${entry.title}`}
            >
              <span>Read full article</span>
              <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </ResourceLink>
            {contextAction.clientSide ? (
              <ResourceLink
                href={contextAction.href}
                className="inline-flex min-h-10 items-center text-sm font-medium text-alloy underline-offset-4 hover:text-volt-text hover:underline focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
              >
                {contextAction.label}
              </ResourceLink>
            ) : (
              <a
                href={to(contextAction.href)}
                className="inline-flex min-h-10 items-center text-sm font-medium text-alloy underline-offset-4 hover:text-volt-text hover:underline focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
              >
                {contextAction.label}
              </a>
            )}
          </div>
          {readingMinutes !== null && (
            <span className="font-mono text-xs text-muted tabular-nums">
              {readingMinutes} min read
            </span>
          )}
        </div>
      </div>
    </li>
  );
}

export function HelpCenterWorkspace() {
  const search = useResourceSearch();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const filters = useMemo(() => readKnowledgeFilters(params, "help"), [params]);
  const href = resourceLibraryRoutes.help;
  const { term, kind, discipline, page, helpTopic } = filters;

  const [expandedSlugs, setExpandedSlugs] = useState<Record<string, boolean>>({});
  const [showAllFaqs, setShowAllFaqs] = useState(false);

  const loadList = useCallback(
    (signal: AbortSignal) => searchKnowledge({ term, kind, discipline, page, helpTopic }, signal),
    [term, kind, discipline, page, helpTopic],
  );
  const query = useResourceQuery(loadList);
  const catalogQuery = useResourceQuery(loadHelpCatalog);

  const result = query.state.status === "ready" ? query.state.value : null;
  const catalog = catalogQuery.state.status === "ready" ? catalogQuery.state.value : null;

  const catalogBySlug = useMemo(() => {
    const map = new Map<string, HelpCatalogEntry>();
    if (catalog) {
      for (const item of catalog.entries) map.set(item.slug, item);
    }
    return map;
  }, [catalog]);

  const orderedEntries = useMemo(() => {
    const raw = result?.entries ?? [];
    if (term || !catalog) return raw;
    const orderMap = new Map(catalog.entries.map((item, idx) => [item.slug, idx]));
    return [...raw].sort((a, b) => {
      const aPos = orderMap.get(a.slug);
      const bPos = orderMap.get(b.slug);
      if (aPos !== undefined && bPos !== undefined) return aPos - bPos;
      if (aPos !== undefined) return -1;
      if (bPos !== undefined) return 1;
      return 0;
    });
  }, [result, term, catalog]);

  const isDefaultOverview = !term && !helpTopic && page === 1;
  const canExpandMore =
    isDefaultOverview && !showAllFaqs && orderedEntries.length > initialFaqLimit;
  const visibleEntries = canExpandMore ? orderedEntries.slice(0, initialFaqLimit) : orderedEntries;

  const totalMatches =
    result && !result.more && page === 1
      ? orderedEntries.length
      : !term && catalog
        ? helpTopic
          ? catalog.topicCounts[helpTopic]
          : catalog.totalCount
        : orderedEntries.length;

  const listHeading = term
    ? "Search results"
    : helpTopic
      ? helpTopicLabel[helpTopic]
      : "Frequently asked questions";

  const topicRows: Array<{ topic: HelpTopic | null; label: string; count: number | null }> = [
    { topic: null, label: "All", count: catalog ? catalog.totalCount : null },
    ...helpTopics.map((topic) => ({
      topic,
      label: topicShortLabel[topic],
      count: catalog ? catalog.topicCounts[topic] : null,
    })),
  ];

  function toggleSlug(slug: string) {
    setExpandedSlugs((current) => ({ ...current, [slug]: !current[slug] }));
  }

  return (
    <article className="mx-auto w-full max-w-337 px-4 pt-5 pb-12 text-alloy sm:px-6 sm:pt-7 lg:px-8 lg:pb-16">
      <ResourceBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Resources", href: "/resources" },
          { label: "Help Center" },
        ]}
      />

      <header className="mt-1">
        <p className="font-mono text-xs font-medium tracking-[0.01em] text-volt-text">
          Customer assistance
        </p>
        <h1 className="mt-1.5 font-display text-[clamp(1.875rem,3vw,2.5rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-alloy">
          Help Center
        </h1>
        <p className="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-muted">
          Find answers about your orders, project files, accounts, and engineering support.
        </p>
        <ResourceSearchForm key={search} path={href} filters={filters} />
      </header>

      <section aria-labelledby="help-categories-heading" className="mt-8">
        <h2
          id="help-categories-heading"
          className="font-display text-lg font-semibold tracking-[-0.015em] text-alloy sm:text-xl"
        >
          What do you need help with?
        </h2>
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {triageCategories.map(({ topic, title, description, icon: Icon }) => {
            const active = helpTopic === topic;
            const count = catalog ? catalog.topicCounts[topic] : null;
            const targetHref = filterHref(href, {
              ...filters,
              helpTopic: active ? null : topic,
              page: 1,
            });
            return (
              <li key={topic} className="flex min-w-0">
                <ResourceLink
                  href={targetHref}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "group flex w-full flex-col justify-between rounded-xl border p-4 transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action sm:p-5",
                    active
                      ? "border-volt-action bg-volt-tint/45"
                      : "border-line bg-white hover:border-alloy/35",
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-lg border transition-colors duration-150",
                          active
                            ? "border-volt-action bg-volt-action text-white"
                            : "border-line bg-mineral text-alloy group-hover:border-alloy/30",
                        )}
                      >
                        <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
                      </span>
                      {count !== null && (
                        <span
                          className={cn(
                            "font-mono text-xs tabular-nums",
                            active ? "font-medium text-volt-text" : "text-muted",
                          )}
                        >
                          {count} {count === 1 ? "article" : "articles"}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 font-display text-[0.9375rem] font-semibold leading-snug text-alloy">
                      {title}
                    </h3>
                    <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted">
                      {description}
                    </p>
                  </div>
                </ResourceLink>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-8 grid items-start gap-8 lg:mt-10 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 lg:col-span-7 xl:col-span-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="help-results-heading"
              className="font-display text-lg font-semibold tracking-[-0.015em] text-alloy sm:text-xl"
            >
              {listHeading}
            </h2>
            <div className="flex items-center gap-3">
              {result && (
                <span className="font-mono text-xs text-muted tabular-nums">
                  {totalMatches} {totalMatches === 1 ? "article" : "articles"}
                </span>
              )}
              {(term || helpTopic) && (
                <ResourceLink href={href} className={inlineActionLink + " min-h-8 text-xs"}>
                  Clear filter
                </ResourceLink>
              )}
            </div>
          </div>

          <nav aria-label="Help Center topics" className="mt-3 flex flex-wrap gap-1.5">
            {topicRows.map(({ topic, label, count }) => {
              const selected = (helpTopic ?? null) === topic;
              const destination = filterHref(href, {
                ...filters,
                helpTopic: topic,
                page: 1,
              });
              return (
                <ResourceLink
                  key={label}
                  href={destination}
                  aria-current={selected ? "true" : undefined}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action sm:text-[0.8125rem]",
                    selected
                      ? "bg-alloy text-white"
                      : "border border-line bg-white text-alloy-soft hover:border-alloy/30 hover:text-alloy",
                  )}
                >
                  <span>{label}</span>
                  {count !== null && (
                    <span
                      className={cn(
                        "font-mono text-[11px] tabular-nums",
                        selected ? "text-white/80" : "text-muted",
                      )}
                    >
                      {count}
                    </span>
                  )}
                </ResourceLink>
              );
            })}
          </nav>

          <section aria-label="Resource results" className="mt-4">
            {query.state.status === "loading" && (
              <>
                <p role="status" className="sr-only">
                  Searching help articles…
                </p>
                <div
                  aria-hidden="true"
                  className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white"
                >
                  {Array.from({ length: 6 }, (_, row) => (
                    <div key={row} className="flex min-h-13 items-center justify-between px-5 py-4">
                      <div className="h-3.5 w-3/5 rounded-xs bg-mineral-deep" />
                      <div className="size-4 rounded-xs bg-mineral-deep" />
                    </div>
                  ))}
                </div>
              </>
            )}

            {query.state.status === "error" && (
              <div
                role="alert"
                className="rounded-xl border border-line bg-white p-5 text-sm text-volt-text"
              >
                <p>{query.state.message}</p>
                <button className={inlineActionLink + " mt-1"} type="button" onClick={query.retry}>
                  Try again
                </button>
              </div>
            )}

            {result && (
              <>
                {result.local && <p className="mb-2 text-xs text-muted">Local preview content</p>}
                {visibleEntries.length ? (
                  <>
                    <p role="status" className="sr-only">
                      {visibleEntries.length}{" "}
                      {visibleEntries.length === 1 ? "help article" : "help articles"} shown.
                    </p>
                    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
                      {visibleEntries.map((entry) => {
                        const meta = catalogBySlug.get(entry.slug);
                        const topic = meta?.topic ?? helpTopic ?? resolveHelpTopic(entry.slug);
                        const body = meta?.body ?? entry.summary;
                        const readingMinutes = meta?.readingMinutes ?? null;
                        const isOpen = Boolean(expandedSlugs[entry.slug]);

                        return (
                          <FaqAccordionRow
                            key={entry.slug}
                            entry={entry}
                            topic={topic}
                            body={body}
                            readingMinutes={readingMinutes}
                            open={isOpen}
                            showSummary={Boolean(term)}
                            showTopicTag={!helpTopic}
                            onToggle={() => toggleSlug(entry.slug)}
                          />
                        );
                      })}
                    </ul>

                    {canExpandMore && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => setShowAllFaqs(true)}
                          className={inlineActionLink}
                        >
                          <span>Browse all FAQs ({orderedEntries.length})</span>
                          <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    {isDefaultOverview &&
                      showAllFaqs &&
                      orderedEntries.length > initialFaqLimit && (
                        <div className="mt-3">
                          <button
                            type="button"
                            onClick={() => setShowAllFaqs(false)}
                            className={inlineActionLink}
                          >
                            <span>Show top {initialFaqLimit} questions</span>
                          </button>
                        </div>
                      )}
                  </>
                ) : (
                  <div className="rounded-xl border border-line bg-white p-6">
                    <p role="status" className="text-sm font-medium text-alloy">
                      No help articles match this filter.
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      Try another search term, switch topics, or contact our support desk for
                      order-specific questions.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-4">
                      <ResourceLink href={href} className={inlineActionLink}>
                        Reset filters
                      </ResourceLink>
                      <ResourceLink href="/resources/support" className={inlineActionLink}>
                        Contact support
                        <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
                      </ResourceLink>
                    </div>
                  </div>
                )}

                {(page > 1 || result.more) && (
                  <nav
                    aria-label="Resource pages"
                    className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2"
                  >
                    {page > 1 && (
                      <ResourceLink
                        className={inlineActionLink}
                        href={filterHref(href, { ...filters, page: page - 1 })}
                      >
                        Previous page
                      </ResourceLink>
                    )}
                    <span className="font-mono text-xs text-muted tabular-nums">Page {page}</span>
                    {result.more && (
                      <ResourceLink
                        className={inlineActionLink}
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
        </div>

        <aside
          aria-labelledby="help-order-support-heading"
          className="rounded-xl border border-alloy-line bg-alloy p-5 text-white lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4 sm:p-6"
        >
          <h2
            id="help-order-support-heading"
            className="font-display text-xl font-semibold leading-tight text-white"
          >
            Need help with an order?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#c2d4cf]">
            Get assistance with delivery, digital downloads, or an existing purchase.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <ResourceLink
              href="/resources/support"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-volt-action px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-volt-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Contact support
            </ResourceLink>
            <ResourceLink
              href={ticketPath}
              className="inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-medium text-white underline underline-offset-4 hover:text-mineral-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Track ticket
            </ResourceLink>
          </div>

          <div className="mt-5 border-t border-alloy-line pt-5">
            <h3 className="font-display text-sm font-semibold text-white">Before contacting us</h3>
            <ul className="mt-3 space-y-3 text-[0.8125rem] leading-relaxed text-[#d4e2de]">
              <li className="flex items-start gap-2">
                <CheckSquare
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-volt"
                />
                <span>
                  Have your order ID ready (e.g.{" "}
                  <code className="font-mono text-xs text-white">LU-2036</code>)
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckSquare
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-volt"
                />
                <span>Include a screenshot or error log if applicable</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckSquare
                  size={16}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-volt"
                />
                <span>Mention the selected edition (Pro, Elite, or Ultimate)</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>

      <section aria-labelledby="help-helpful-resources" className="mt-10 border-t border-line pt-8">
        <h2
          id="help-helpful-resources"
          className="font-display text-lg font-semibold tracking-[-0.015em] text-alloy sm:text-xl"
        >
          Helpful resources
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
          {helpfulResources.map(({ label, href: linkHref, icon: Icon }, index) => (
            <div key={label} className="flex items-center gap-6">
              {index > 0 && (
                <span aria-hidden="true" className="hidden h-5 w-px bg-line sm:block" />
              )}
              <ResourceLink
                href={linkHref}
                className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-alloy transition-colors duration-150 hover:text-volt-text focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
              >
                <Icon
                  size={18}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="shrink-0 text-muted transition-colors duration-150 group-hover:text-volt-text"
                />
                <span className="underline decoration-volt-text/50 underline-offset-4 group-hover:decoration-current">
                  {label}
                </span>
                <ArrowRight
                  size={15}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="shrink-0 text-volt-text"
                />
              </ResourceLink>
            </div>
          ))}
        </div>

        <aside
          aria-labelledby="help-still-need-assistance"
          className="mt-5 flex flex-col gap-3 rounded-xl border border-line bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-start gap-3 sm:items-center">
            <Headphones
              size={18}
              strokeWidth={1.5}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-muted sm:mt-0"
            />
            <p className="text-sm leading-relaxed text-alloy">
              <strong id="help-still-need-assistance" className="font-display font-semibold">
                Still need assistance?
              </strong>{" "}
              <span className="text-muted">
                Our engineering team can help with orders, files, or setup.
              </span>
            </p>
          </div>
          <ResourceLink href="/resources/support" className={inlineActionLink + " shrink-0"}>
            <span>Contact support</span>
            <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
          </ResourceLink>
        </aside>
      </section>
    </article>
  );
}
