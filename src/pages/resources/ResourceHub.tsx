import { ArrowRight, Headphones } from "lucide-react";
import { useResourceSearch } from "@/resources/navigation";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { readKnowledgeFilters, ticketPath } from "@/resources/model";
import { loadPopularResources, popularResourceCount } from "@/resources/repository";
import { useCustomerData } from "@/workspace/use-customer-data";
import { FeaturedTechnicalGuides } from "./FeaturedTechnicalGuides";
import { KnowledgeResults } from "./KnowledgePages";
import { ProjectDisciplineCards } from "./ProjectDisciplineCards";
import { ResourceFaqs } from "./ResourceFaqs";
import { ResourceSearchForm } from "./ResourceSearchForm";

const resourceCards = [
  {
    title: "Project Guides",
    body: "Step-by-step guides to help you choose, set up, and build engineering projects.",
    slug: "guides",
    action: "Browse guides",
    iconPath:
      "M5 22V7a2 2 0 0 1 2-2h18a2 2 0 0 1 2 2v15M3 24l2-2h22l2 2v2H3zM12 10l-3 3 3 3m8-6 3 3-3 3m-3-7-2 8",
  },
  {
    title: "Documentation",
    body: "Technical details, file formats, setup instructions, and implementation references.",
    slug: "docs",
    action: "View documentation",
    iconPath:
      "M18 3H7a2 2 0 0 0-2 2v22a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V12L18 3zM18 3v9h9M10 17h12m-12 5h9",
  },
  {
    title: "Help Center",
    body: "Find answers about orders, downloads, accounts, and projects.",
    slug: "help",
    action: "Get help",
    iconPath:
      "M16 3a13 13 0 1 0 0 26 13 13 0 1 0 0-26zm0 6.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 1 0 0-13zM5.3 8.6l4.9 4.9m-1.6-8.2 4.9 4.9m10-4.9-4.9 4.9m8.2-1.6-4.9 4.9m4.9 10-4.9-4.9m1.6 8.2-4.9-4.9m-10 4.9 4.9-4.9m-8.2 1.6 4.9-4.9",
  },
  {
    title: "Contact Support",
    body: "Get help with purchases, technical issues, or custom project enquiries.",
    slug: "support",
    action: "Contact us",
    iconPath:
      "M5 16v-2a11 11 0 0 1 22 0v2M5 16H4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h4v-8H5zm22 0h1a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4v-8h3zm0 8a4 4 0 0 1-4 4h-3m0 0a1.5 1.5 0 1 0-3 0 1.5 1.5 0 1 0 3 0z",
  },
] as const;

const popularIcons = {
  guide:
    "M12 6v14m0-14C9 4 6 4 2.5 5v13.5C6 17.5 9 17.5 12 20c3-2.5 6-2.5 9.5-1.5V5C18 4 15 4 12 6Z",
  help: "M12 3v12m-4-4 4 4 4-4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4",
  doc: "M8 4H5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-3M8 3h8v4H8zM8 13h8m-8 4h6",
};
const sectionHeading =
  "font-display text-[clamp(1.375rem,2.1vw,2rem)] font-extrabold leading-tight tracking-tight text-alloy";
const resourceLink =
  "inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-volt-action underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action";
const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-volt-action px-4 text-sm font-semibold text-white transition-colors hover:bg-volt-action-hover motion-reduce:transition-none";

const popularRow =
  "grid min-h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-1 py-1.5";

function PopularResources() {
  const { state, retry } = useCustomerData("popular-resources", loadPopularResources);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1.12fr_1fr] lg:gap-5">
      <section className="min-w-0" aria-labelledby="popular-resources">
        <h2 id="popular-resources" className={sectionHeading}>
          Popular resources
        </h2>
        <div className="mt-2 min-h-[calc(12rem+2px)]">
          {state.status === "loading" && (
            <>
              <p className="sr-only" role="status">
                Loading popular resources…
              </p>
              <div aria-hidden="true" className="divide-y divide-line">
                {Array.from({ length: popularResourceCount }, (_, index) => (
                  <div key={index}>
                    <div className={popularRow}>
                      <div className="size-9 rounded-sm bg-mineral-deep" />
                      <div className="grid gap-1.5">
                        <div className="h-3 w-2/3 rounded-xs bg-mineral-deep" />
                        <div className="h-2.5 w-1/3 rounded-xs bg-mineral-deep" />
                      </div>
                      <div className="size-4 rounded-xs bg-mineral-deep" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          {state.status === "error" && (
            <div className="py-2">
              <p role="alert" className="text-sm">
                Popular resources are temporarily unavailable.
              </p>
              <button type="button" className={resourceLink + " mt-1"} onClick={retry}>
                Try again
              </button>
            </div>
          )}
          {state.status === "ready" &&
            (state.value.length === 0 ? (
              <p role="status" className="py-2 text-sm text-muted">
                No popular resources are available yet.
              </p>
            ) : (
              <ul role="list" className="divide-y divide-line">
                {state.value.map(({ id, kind, href, title, summary, category, readingMinutes }) => {
                  const titleId = "popular-title-" + id;
                  const metaId = "popular-meta-" + id;
                  const summaryId = summary ? "popular-summary-" + id : undefined;
                  return (
                    <li key={id}>
                      <ResourceLink
                        href={href}
                        aria-labelledby={titleId}
                        aria-describedby={summaryId ? metaId + " " + summaryId : metaId}
                        className={
                          popularRow +
                          " group rounded-sm hover:bg-mineral-deep focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150"
                        }
                      >
                        <span className="grid size-9 place-items-center rounded-sm bg-mineral-deep">
                          <svg
                            viewBox="0 0 24 24"
                            className="size-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d={popularIcons[kind]} />
                          </svg>
                        </span>
                        <span className="min-w-0">
                          <span
                            id={titleId}
                            title={title}
                            className="line-clamp-2 text-sm leading-4 font-semibold wrap-anywhere underline-offset-2 group-hover:underline group-focus-visible:underline"
                          >
                            {title}
                          </span>
                          <span
                            id={metaId}
                            className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs leading-4"
                          >
                            <span className="rounded-xs bg-mineral-deep px-1.5">{category}</span>
                            {readingMinutes !== null && (
                              <span className="text-muted">{readingMinutes} min read</span>
                            )}
                          </span>
                          {summaryId && (
                            <span id={summaryId} hidden>
                              {summary}
                            </span>
                          )}
                        </span>
                        <ArrowRight size={17} className="text-volt-action" aria-hidden="true" />
                      </ResourceLink>
                    </li>
                  );
                })}
              </ul>
            ))}
        </div>
      </section>
      <aside
        aria-labelledby="order-support"
        className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 rounded-xl bg-alloy p-4 text-white sm:gap-x-4 sm:p-6 lg:mt-2"
      >
        <svg
          viewBox="0 0 40 32"
          className="mt-1 h-8 w-10 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 5h34v7a4 4 0 0 0 0 8v7H3v-7a4 4 0 0 0 0-8zM12 9v2m0 4v2m0 4v2m6-10h13m-13 6h8" />
        </svg>
        <div>
          <h2 id="order-support" className="font-display text-xl leading-tight font-bold">
            Need help with an order?
          </h2>
          <p className="mt-1 max-w-sm text-sm leading-snug">
            Get support with your purchase, downloads, file access, or any order-related issue.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <ResourceLink
              className={primary + " focus-visible:outline-white"}
              href="/resources/support"
            >
              Contact support
            </ResourceLink>
            <ResourceLink
              className="inline-flex min-h-11 items-center gap-1.5 text-sm underline underline-offset-4 hover:text-mineral-deep focus-visible:outline-white"
              href={ticketPath}
            >
              Track existing ticket <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
            </ResourceLink>
          </div>
        </div>
      </aside>
    </div>
  );
}

export function ResourceHub() {
  const search = useResourceSearch();
  const filters = readKnowledgeFilters(new URLSearchParams(search));
  return (
    <article className="mx-auto grid w-full max-w-337 grid-cols-1 gap-7 px-4 py-5 text-alloy wrap-anywhere sm:px-6 sm:py-6 lg:gap-8 lg:px-8">
      <section className="rounded-2xl bg-mineral-deep px-5 py-6 sm:px-8">
        <div className="border-s-3 border-volt pl-3 text-xs font-semibold tracking-widest uppercase">
          LevUp knowledge base
        </div>
        <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3.25rem)] font-extrabold leading-none tracking-tight">
          Resources &amp; Support
        </h1>
        <p className="mt-2 text-base text-alloy">
          Find guides, technical documentation, and answers for your projects.
        </p>
        <ResourceSearchForm key={search} path="/resources" filters={filters} />
        <ul
          className="mt-2 flex flex-wrap items-center justify-center gap-x-4 text-sm"
          aria-label="Popular searches"
        >
          <li>Popular</li>
          {[
            ["Getting started", "choose project"],
            ["Project files", "files"],
            ["Order support", "order"],
          ].map(([label, term]) => (
            <li key={term}>
              <ResourceLink
                className={resourceLink}
                href={"/resources?q=" + encodeURIComponent(term)}
              >
                {label}
              </ResourceLink>
            </li>
          ))}
        </ul>
      </section>

      {(filters.term || filters.discipline) && (
        <KnowledgeResults path="/resources" filters={filters} />
      )}

      <section className="section-reveal" aria-labelledby="resource-topics">
        <h2 id="resource-topics" className={sectionHeading}>
          What can we help you with?
        </h2>
        <ul role="list" className="mt-3 grid auto-rows-fr gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {resourceCards.map(({ title, body, slug, action, iconPath }) => {
            const id = "resource-card-" + slug;
            return (
              <li key={slug} className="flex min-w-0">
                <ResourceLink
                  href={"/resources/" + slug}
                  aria-labelledby={id + "-title " + id + "-action"}
                  aria-describedby={id + "-description"}
                  className="group relative flex w-full flex-col items-start rounded-md border border-alloy/25 bg-white px-4 py-3 font-sans hover:border-alloy/60 hover:bg-mineral/50 focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action active:border-alloy active:bg-mineral-deep motion-safe:transition-colors motion-safe:duration-150"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-e-2 top-2 size-2.5 bg-volt [clip-path:polygon(0_0,100%_0,100%_100%)]"
                  />
                  <svg
                    viewBox="0 0 32 32"
                    className="size-8 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d={iconPath} />
                  </svg>
                  <h3
                    id={id + "-title"}
                    className="mt-1.5 font-display text-base leading-tight font-extrabold"
                  >
                    {title}
                  </h3>
                  <p id={id + "-description"} className="mt-1 flex-1 text-sm leading-snug">
                    {body}
                  </p>
                  <span
                    id={id + "-action"}
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-volt-text underline decoration-volt-text/65 underline-offset-3 group-hover:decoration-current group-focus-visible:decoration-current"
                  >
                    {action}
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </ResourceLink>
              </li>
            );
          })}
        </ul>
      </section>

      <PopularResources />

      <ProjectDisciplineCards />

      <ResourceFaqs />

      <FeaturedTechnicalGuides />

      <aside
        aria-labelledby="resources-assistance"
        className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-alloy-line bg-alloy px-4 py-3 text-mineral sm:px-5"
      >
        <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
          <Headphones
            size={22}
            strokeWidth={1.6}
            className="mt-1 shrink-0 text-volt"
            aria-hidden="true"
          />
          <div>
            <h2 id="resources-assistance" className="font-display text-lg leading-tight font-bold">
              Still need assistance?
            </h2>
            <p className="mt-1 text-sm leading-snug">
              Our engineering support team can help with orders, project files, technical questions,
              and custom development enquiries.
            </p>
          </div>
        </div>
        <ResourceLink
          className={primary + " focus-visible:outline-white"}
          href="/resources/support"
        >
          Contact Support <ArrowRight size={16} className="shrink-0" aria-hidden="true" />
        </ResourceLink>
      </aside>
    </article>
  );
}
