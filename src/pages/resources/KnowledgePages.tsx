import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { useCallback, useMemo } from "react";
import { authEntry } from "@/auth/auth-navigation";
import { useAuth } from "@/auth/auth-context";
import { DataView } from "@/components/workspace/WorkspaceUI";
import { to } from "@/lib/routes";
import {
  disciplineLabel,
  disciplines,
  filterHref,
  helpTopicLabel,
  kindLabel,
  knowledgeHref,
  readKnowledgeFilters,
  ticketPath,
  type KnowledgeFilters,
  type ResourceKind,
} from "@/resources/model";
import { loadKnowledge, loadKnowledgeFiles, searchKnowledge } from "@/resources/repository";
import { ResourceFileList } from "./ResourceFileList";
import { useCustomerData } from "@/workspace/use-customer-data";

const library = {
  guide: {
    href: "/resources/guides",
    title: "Engineering Project Guides",
    description: "Choose a project, prepare your tools, and follow the steps for your build.",
  },
  doc: {
    href: "/resources/docs",
    title: "Documentation Library",
    description: "Find setup notes, technical references, and files available for your projects.",
  },
  help: {
    href: "/resources/help",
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
    <a href={to(href)} className={link}>
      <ArrowLeft size={16} aria-hidden="true" />
      {children}
    </a>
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
    () => searchKnowledge({ term, kind, discipline, page, helpTopic }),
    [term, kind, discipline, page, helpTopic],
  );
  const query = useCustomerData(path, load);
  return (
    <section
      className="rounded-xl border border-line bg-white p-4 sm:p-6"
      aria-label={onlyRelated ? "Related resources" : "Resource results"}
    >
      <h2 className="font-display text-lg font-bold">
        {onlyRelated ? "Related resources" : filters.term ? "Search results" : "Browse resources"}
      </h2>
      <DataView {...query}>
        {({ entries, more, local }) => {
          const rows = onlyRelated
            ? entries.filter((entry) => entry.slug !== onlyRelated).slice(0, 3)
            : entries;
          return (
            <>
              {local && !onlyRelated && (
                <p className="mt-2 text-xs text-muted">Local preview content</p>
              )}
              {rows.length ? (
                <ul className="mt-2 divide-y divide-line">
                  {rows.map((entry) => (
                    <li key={knowledgeHref(entry)}>
                      <a
                        href={to(knowledgeHref(entry))}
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
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-muted">
                  {onlyRelated
                    ? "Explore all resources for more guidance."
                    : "No resources match. Try another term or clear the discipline filter."}
                </p>
              )}
              {!onlyRelated && (page > 1 || more) && (
                <nav
                  aria-label="Resource pages"
                  className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-2"
                >
                  {page > 1 && (
                    <a className={link} href={to(filterHref(path, { ...filters, page: page - 1 }))}>
                      Previous page
                    </a>
                  )}
                  <span className="text-sm text-muted">Page {page}</span>
                  {more && (
                    <a className={link} href={to(filterHref(path, { ...filters, page: page + 1 }))}>
                      Next page
                    </a>
                  )}
                </nav>
              )}
            </>
          );
        }}
      </DataView>
    </section>
  );
}

export function KnowledgeLibrary({ kind }: { kind: ResourceKind }) {
  const { href, title: heading, description } = library[kind];
  const filters = readKnowledgeFilters(new URLSearchParams(window.location.search), kind);
  return (
    <article className={layout}>
      <BackLink href="/resources">Resources &amp; Support</BackLink>
      <h1 className={title}>{heading}</h1>
      <p className="mt-2 text-muted">{description}</p>
      <form
        action={to(href)}
        role="search"
        className="my-5 flex flex-wrap items-end gap-3 rounded-lg border border-line bg-mineral-deep p-3 sm:p-4"
      >
        <label className="min-w-36 flex-1 basis-44 text-sm font-semibold">
          Search {kind === "help" ? "help articles" : kind === "doc" ? "documentation" : "guides"}
          <input
            name="q"
            type="search"
            maxLength={120}
            defaultValue={filters.term}
            className="workspace-input mt-1 bg-white"
          />
        </label>
        {kind === "help" ? (
          <label className="min-w-36 flex-1 text-sm font-semibold sm:max-w-48">
            Topic
            <select
              name="topic"
              defaultValue={filters.helpTopic ?? ""}
              className="workspace-input mt-1 bg-white"
            >
              <option value="">All topics</option>
              {Object.entries(helpTopicLabel).map(([topic, label]) => (
                <option value={topic} key={topic}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="min-w-36 flex-1 text-sm font-semibold sm:max-w-48">
            Discipline
            <select
              name="discipline"
              defaultValue={filters.discipline ?? ""}
              className="workspace-input mt-1 bg-white"
            >
              <option value="">All disciplines</option>
              {disciplines.map((discipline) => (
                <option value={discipline} key={discipline}>
                  {disciplineLabel[discipline]}
                </option>
              ))}
            </select>
          </label>
        )}
        <button className="inline-flex min-h-11 items-center gap-2 rounded-md bg-alloy px-4 text-sm font-semibold text-white">
          <Search size={16} aria-hidden="true" />
          Search
        </button>
      </form>
      <KnowledgeResults path={href} filters={filters} />
      {kind === "help" && (
        <a href={to("/resources/support")} className={link + " mt-4"}>
          Contact support <ArrowRight size={16} aria-hidden="true" />
        </a>
      )}
    </article>
  );
}

export function KnowledgeArticle({ kind, slug }: { kind: ResourceKind; slug: string }) {
  const { href, title: heading } = library[kind];
  const load = useMemo(() => loadKnowledge(kind, slug), [kind, slug]);
  const query = useCustomerData(slug, load);
  return (
    <article className={layout}>
      <BackLink href={href}>{heading}</BackLink>
      <DataView {...query}>
        {({ entry, local }) =>
          entry ? (
            <>
              <header className="mt-4 border-b border-line pb-5">
                <p className="text-sm font-semibold text-volt-text">
                  {kindLabel[entry.kind]}
                  {entry.discipline ? " · " + disciplineLabel[entry.discipline] : ""}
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
