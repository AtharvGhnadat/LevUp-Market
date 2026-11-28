import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCallback, useMemo } from "react";
import { authEntry } from "@/auth/auth-navigation";
import { useAuth } from "@/auth/auth-context";
import { DataView } from "@/components/workspace/WorkspaceUI";
import { to } from "@/lib/routes";
import { useResourceSearch } from "@/resources/navigation";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { useResourceQuery } from "@/resources/use-resource-query";
import { ResourceSearchForm } from "./ResourceSearchForm";
import {
  disciplineLabel,
  filterHref,
  kindLabel,
  knowledgeHref,
  readKnowledgeFilters,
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
    title: "Engineering Project Guides",
    description: "Choose a project, prepare your tools, and follow the steps for your build.",
  },
  doc: {
    href: resourceLibraryRoutes.doc,
    title: "Documentation Library",
    description: "Find setup notes, technical references, and files available for your projects.",
  },
  help: {
    href: resourceLibraryRoutes.help,
    title: "Help Center & Buyer FAQs",
    description: "Find answers about purchases, project files, delivery, and support.",
  },
};

const layout = "mx-auto w-full max-w-5xl px-4 py-8 text-alloy sm:px-8 sm:py-12";
const title =
  "mt-4 font-display text-[clamp(1.8rem,4vw,3rem)] font-extrabold leading-tight tracking-tight";
const link =
  "inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-volt-text underline-offset-4 hover:underline";

function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <ResourceLink href={href} className={link}>
      <ArrowLeft size={16} aria-hidden="true" />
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
  const { term, kind, discipline, page, helpTopic } = filters;
  const load = useCallback(
    (signal: AbortSignal) => searchKnowledge({ term, kind, discipline, page, helpTopic }, signal),
    [term, kind, discipline, page, helpTopic],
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
      <h2 className="font-display text-lg font-bold">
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
                      <ArrowRight size={17} className="text-volt-text" aria-hidden="true" />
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
              <span className="text-sm text-muted">Page {page}</span>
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
  const { href, title: heading, description } = library[kind];
  const search = useResourceSearch();
  const params = new URLSearchParams(search);
  const filters = readKnowledgeFilters(params, kind);
  const showDiscipline =
    kind !== "help" && (filters.discipline || Boolean(params.get("discipline")));
  return (
    <article className={layout}>
      <BackLink href="/resources">Resources &amp; Support</BackLink>
      <h1 className={title}>{heading}</h1>
      <p className="mt-2 text-muted">{description}</p>
      <ResourceSearchForm key={search} path={href} filters={filters} />
      {showDiscipline && (
        <div className="mb-3 flex flex-wrap items-center gap-x-3 rounded-md border border-line bg-mineral px-3 text-sm">
          <p role="status" className="py-2">
            {filters.discipline ? (
              <>
                Discipline <strong className="ms-1">{disciplineLabel[filters.discipline]}</strong>
              </>
            ) : (
              "That discipline is unavailable. Showing all disciplines."
            )}
          </p>
          <ResourceLink
            className={link + " min-h-11 underline"}
            href={filterHref(href, { ...filters, discipline: null, page: 1 })}
            onClick={(event) => {
              if (
                !event.button &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey
              )
                requestAnimationFrame(() =>
                  document.getElementById("resource-query")?.focus({ preventScroll: true }),
                );
            }}
          >
            Clear discipline filter
          </ResourceLink>
        </div>
      )}
      <KnowledgeResults path={href} filters={filters} />
      {kind === "help" && (
        <ResourceLink href={"/resources/support"} className={link + " mt-4"}>
          Contact support <ArrowRight size={16} aria-hidden="true" />
        </ResourceLink>
      )}
    </article>
  );
}

export function KnowledgeArticle({ kind, slug }: { kind: ResourceKind; slug: string }) {
  const { href, title: heading } = library[kind];
  const load = useMemo(() => loadKnowledge(kind, slug), [kind, slug]);
  const query = useCustomerData(slug, load);
  const guide = kind === "guide" && query.state.status === "ready" ? query.state.value.entry : null;
  const minutes = estimateReadingMinutes(guide?.body);
  const libraryHref = guide?.discipline
    ? href + "?" + new URLSearchParams({ discipline: guide.discipline })
    : href;
  return (
    <article className={layout}>
      <BackLink href={libraryHref}>{heading}</BackLink>
      <DataView {...query}>
        {({ entry, local }) =>
          entry ? (
            <>
              <header className="mt-4 border-b border-line pb-5">
                <p className="text-sm font-semibold text-volt-text">
                  {kindLabel[entry.kind]}
                  {entry.discipline ? " · " + disciplineLabel[entry.discipline] : ""}
                  {minutes !== null && ` · ${minutes} min read`}
                </p>
                <h1 className={title + " mt-2 wrap-anywhere"}>{entry.title}</h1>
                <p className="mt-2 max-w-2xl text-muted wrap-anywhere">{entry.summary}</p>
              </header>
              <div className="my-6 max-w-3xl space-y-4 leading-relaxed wrap-anywhere">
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
              <KnowledgeResults
                path={href}
                filters={{
                  term: "",
                  kind,
                  discipline: entry.discipline,
                  page: 1,
                  helpTopic: entry.help_topic,
                }}
                onlyRelated={slug}
              />
            </>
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
