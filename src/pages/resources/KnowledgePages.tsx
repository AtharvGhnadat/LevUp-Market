import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import { useCallback, useMemo } from "react";
import { authEntry } from "@/auth/auth-navigation";
import { useAuth } from "@/auth/auth-context";
import { DataView } from "@/components/workspace/WorkspaceUI";
import { to } from "@/lib/routes";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { useResourceQuery } from "@/resources/use-resource-query";
import { ResourceBreadcrumb } from "./ResourceBreadcrumb";
import { DocumentationWorkspace } from "./DocumentationWorkspace";
import { HelpCenterWorkspace } from "./HelpCenterWorkspace";
import { ProjectGuidesWorkspace } from "./ProjectGuidesWorkspace";
import {
  disciplineLabel,
  filterHref,
  kindLabel,
  knowledgeHref,
  resourceLibraryRoutes,
  ticketPath,
  type KnowledgeFilters,
  type ResourceKind,
} from "@/resources/model";
import { loadKnowledge, loadKnowledgeFiles, searchKnowledge } from "@/resources/repository";
import { estimateReadingMinutes } from "@/resources/reading-time";
import { ResourceFileList } from "./ResourceFileList";
import { useCustomerData } from "@/workspace/use-customer-data";

const library = {
  guide: {
    href: resourceLibraryRoutes.guide,
    title: "Project Guides",
    description: "Straightforward help for choosing, buying and setting up your projects.",
  },
  doc: {
    href: resourceLibraryRoutes.doc,
    title: "Documentation",
    description:
      "Setup references, file formats, and compatibility notes for your engineering projects.",
  },
  help: {
    href: resourceLibraryRoutes.help,
    title: "Help Center",
    description: "Find answers about purchases, project files, delivery, and support.",
  },
};

const layout =
  "mx-auto w-full max-w-337 px-4 pt-5 pb-12 text-alloy sm:px-6 sm:pt-7 lg:px-8 lg:pb-16";
const title =
  "mt-1.5 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.12] tracking-[-0.02em] text-alloy";
const link =
  "inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-volt-text underline-offset-4 hover:underline focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action";

function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <ResourceLink href={href} className={link}>
      <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
      {children}
    </ResourceLink>
  );
}

export function KnowledgeResults({
  path,
  filters,
  onlyRelated,
}: {
  path: string;
  filters: KnowledgeFilters;
  onlyRelated?: string;
}) {
  const { term, kind, discipline, page, helpTopic, guideTopic, docTopic } = filters;
  const load = useCallback(
    (signal: AbortSignal) =>
      searchKnowledge({ term, kind, discipline, page, helpTopic, guideTopic, docTopic }, signal),
    [term, kind, discipline, page, helpTopic, guideTopic, docTopic],
  );
  const query = useResourceQuery(load);
  const result = query.state.status === "ready" ? query.state.value : null;
  const entries = result?.entries ?? [];
  const rows = onlyRelated
    ? entries.filter((entry) => entry.slug !== onlyRelated).slice(0, 3)
    : entries;
  const activeDiscipline = !onlyRelated && discipline ? disciplineLabel[discipline] : null;
  return (
    <section
      className={
        "rounded-xl border border-line bg-white p-4 sm:p-6" + (activeDiscipline ? " min-h-60" : "")
      }
      aria-label={onlyRelated ? "Related resources" : "Resource results"}
    >
      <h2 className="font-display text-lg font-bold tracking-tight text-alloy">
        {onlyRelated ? "Related resources" : filters.term ? "Search results" : "Browse resources"}
      </h2>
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
                <div key={row} className="grid min-h-14 content-center gap-2 py-2">
                  <div className="h-3 w-1/2 rounded-xs bg-mineral-deep" />
                  <div className="h-2.5 w-3/4 rounded-xs bg-mineral-deep" />
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {query.state.status === "error" && (
        <div role="alert" className="mt-3 text-sm text-volt-text">
          <p>{query.state.message}</p>
          <button className={link} type="button" onClick={query.retry}>
            Try again
          </button>
        </div>
      )}
      {result && (
        <>
          {result.local && !onlyRelated && (
            <p className="mt-2 text-xs text-muted">Local preview content</p>
          )}
          {rows.length ? (
            <>
              {!onlyRelated && (
                <p role="status" className="sr-only">
                  {rows.length} {rows.length === 1 ? "resource" : "resources"} on this page.
                </p>
              )}
              <ul className="mt-2 divide-y divide-line">
                {rows.map((entry) => (
                  <li key={knowledgeHref(entry)}>
                    <ResourceLink
                      href={knowledgeHref(entry)}
                      className="group grid grid-cols-[1fr_auto] items-center gap-3 py-3"
                    >
                      <span className="min-w-0">
                        <span className="block text-xs font-medium text-muted">
                          {kindLabel[entry.kind]}
                          {entry.discipline ? " · " + disciplineLabel[entry.discipline] : ""}
                        </span>
                        <strong className="mt-0.5 block font-display wrap-anywhere group-hover:underline">
                          {entry.title}
                        </strong>
                        <span className="mt-1 block text-sm text-muted wrap-anywhere">
                          {entry.summary}
                        </span>
                      </span>
                      <ArrowRight
                        size={17}
                        strokeWidth={1.5}
                        className="text-volt-text"
                        aria-hidden="true"
                      />
                    </ResourceLink>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p role={onlyRelated ? undefined : "status"} className="mt-3 text-sm text-muted">
              {onlyRelated
                ? "Explore all resources for more guidance."
                : activeDiscipline
                  ? `No published ${activeDiscipline.toLowerCase()} resources match. Try another term or clear the discipline filter.`
                  : "No resources match. Try another term or clear the discipline filter."}
            </p>
          )}
          {!onlyRelated && (page > 1 || result.more) && (
            <nav
              aria-label="Resource pages"
              className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-2"
            >
              {page > 1 && (
                <ResourceLink
                  className={link}
                  href={filterHref(path, { ...filters, page: page - 1 })}
                >
                  Previous page
                </ResourceLink>
              )}
              <span className="text-sm text-muted tabular-nums">Page {page}</span>
              {result.more && (
                <ResourceLink
                  className={link}
                  href={filterHref(path, { ...filters, page: page + 1 })}
                >
                  Next page
                </ResourceLink>
              )}
            </nav>
          )}
        </>
      )}
    </section>
  );
}

export function KnowledgeLibrary({ kind }: { kind: ResourceKind }) {
  if (kind === "guide") {
    return <ProjectGuidesWorkspace />;
  }
  if (kind === "doc") {
    return <DocumentationWorkspace />;
  }
  return <HelpCenterWorkspace />;
}

export function KnowledgeArticle({ kind, slug }: { kind: ResourceKind; slug: string }) {
  const { href, title: heading } = library[kind];
  const load = useMemo(() => loadKnowledge(kind, slug), [kind, slug]);
  const query = useCustomerData(slug, load);
  const entryData = query.state.status === "ready" ? query.state.value.entry : null;
  const minutes = estimateReadingMinutes(entryData?.body);
  const libraryHref =
    kind === "help" && entryData?.help_topic
      ? href + "?" + new URLSearchParams({ topic: entryData.help_topic })
      : entryData?.discipline
        ? href + "?" + new URLSearchParams({ discipline: entryData.discipline })
        : href;

  return (
    <article className={layout}>
      <ResourceBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Resources", href: "/resources" },
          { label: heading, href: libraryHref },
          ...(entryData ? [{ label: entryData.title }] : []),
        ]}
      />
      <DataView {...query}>
        {({ entry, local }) =>
          entry ? (
            <div className="mt-2 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
              <div className="min-w-0 max-w-3xl">
                <header className="border-b border-line pb-5">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-volt-text">
                    <span>
                      {kindLabel[entry.kind]}
                      {entry.discipline ? " · " + disciplineLabel[entry.discipline] : ""}
                    </span>
                    {minutes !== null && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <span aria-hidden="true">·</span>
                        <Clock size={14} strokeWidth={1.5} aria-hidden="true" />
                        <span>{minutes} min read</span>
                      </span>
                    )}
                  </p>
                  <h1 className={title + " mt-2 wrap-anywhere"}>{entry.title}</h1>
                  <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-muted wrap-anywhere">
                    {entry.summary}
                  </p>
                </header>
                <div className="my-6 space-y-4 text-[0.9375rem] leading-relaxed text-alloy wrap-anywhere">
                  {entry.body.split(/\n\s*\n/).map((paragraph, index) => (
                    <p className="whitespace-pre-line" key={index}>
                      {paragraph}
                    </p>
                  ))}
                </div>
                {kind === "doc" && !local && (
                  <ProjectFiles id={entry.id} path={knowledgeHref(entry)} />
                )}
                {kind === "help" && (
                  <div className="mb-5 flex flex-wrap gap-x-5">
                    <a href={to("/dashboard/orders")} className={link}>
                      View orders
                    </a>
                    <a href={to("/dashboard/projects")} className={link}>
                      Find purchased files
                    </a>
                    <a href={to(ticketPath)} className={link}>
                      Open a support ticket
                    </a>
                  </div>
                )}
                <div className="mt-6 border-t border-line pt-4">
                  <BackLink href={kind === "guide" ? href : libraryHref}>
                    {kind === "guide" ? "Browse all guides" : `Back to ${heading}`}
                  </BackLink>
                </div>
              </div>
              <aside className="min-w-0 lg:sticky lg:top-24">
                <KnowledgeResults
                  path={href}
                  filters={{
                    term: "",
                    kind,
                    discipline: entry.discipline,
                    page: 1,
                    helpTopic: entry.help_topic,
                    guideTopic: null,
                  }}
                  onlyRelated={slug}
                />
              </aside>
            </div>
          ) : (
            <div className="mt-4">
              <h1 className={title}>Resource unavailable</h1>
              <p className="mt-2 text-muted">
                This resource could not be found. Browse the library for available articles.
              </p>
            </div>
          )
        }
      </DataView>
    </article>
  );
}

function ProjectFiles({ id, path }: { id: string; path: string }) {
  const { state } = useAuth();
  return (
    <section className="mb-5 rounded-lg border border-line bg-mineral-deep p-4">
      <h2 className="font-display font-bold">Project files</h2>
      {state.status === "signed-in" ? (
        <AuthorizedFiles id={id} key={state.user.id} />
      ) : (
        <a className={link} href={authEntry("/login", path)}>
          Sign in to check your file access
        </a>
      )}
    </section>
  );
}
function AuthorizedFiles({ id }: { id: string }) {
  const query = useCustomerData(id, loadKnowledgeFiles);
  return (
    <DataView {...query}>
      {(files) =>
        files.length ? (
          <ResourceFileList files={files} operation="download-doc" />
        ) : (
          <p className="mt-2 text-sm text-muted">There are no files available for this account.</p>
        )
      }
    </DataView>
  );
}
