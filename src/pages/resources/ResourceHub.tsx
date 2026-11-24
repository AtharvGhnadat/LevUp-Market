import {
  ArrowDownToLine,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ClipboardList,
  FileText,
  Headphones,
  Laptop,
  LifeBuoy,
  Search,
  ShoppingCart,
  Ticket,
  Truck,
  Repeat2,
} from "lucide-react";
import { to } from "@/lib/routes";
import {
  disciplineLabel,
  disciplines,
  knowledgeHref,
  readKnowledgeFilters,
  ticketPath,
} from "@/resources/model";
import { loadShowcase } from "@/resources/repository";
import { useCustomerData } from "@/workspace/use-customer-data";
import { KnowledgeResults } from "./KnowledgePages";

const tracks = [
  {
    title: "Project Guides",
    body: "Step-by-step guidance to help you choose, set up, and build your project.",
    href: "/resources/guides",
    link: "Browse guides",
    icon: Laptop,
  },
  {
    title: "Documentation",
    body: "Technical references, setup checklists, and project file details.",
    href: "/resources/docs",
    link: "View documentation",
    icon: FileText,
  },
  {
    title: "Help Center",
    body: "Find answers about purchases, delivery, downloads, and changes.",
    href: "/resources/help",
    link: "Get help",
    icon: LifeBuoy,
  },
  {
    title: "Contact Support",
    body: "Get help with an order, a custom request, or a technical issue.",
    href: "/resources/support",
    link: "Contact us",
    icon: Headphones,
  },
];

const popular = [
  {
    slug: "choose-an-engineering-project",
    label: "Buying guide",
    href: "/resources/guides/choose-an-engineering-project",
    icon: BookOpen,
  },
  {
    slug: "accessing-project-files",
    label: "Orders & downloads",
    href: "/resources/help/articles/accessing-project-files",
    icon: ArrowDownToLine,
  },
  {
    slug: "hardware-setup-checklist",
    label: "Documentation",
    href: "/resources/docs/projects/hardware-setup-checklist",
    icon: ClipboardList,
  },
];
const featured = [
  { discipline: "hardware", slug: "sensor-integration" },
  { discipline: "software", slug: "development-environment" },
  { discipline: "hybrid", slug: "integrate-a-hybrid-build" },
] as const;
const faqs = [
  { title: "Purchases", slug: "what-a-package-includes", icon: ShoppingCart },
  { title: "Delivery", slug: "delivery-and-tracking", icon: Truck },
  { title: "File access", slug: "accessing-project-files", icon: ArrowDownToLine },
  { title: "Project changes", slug: "request-a-project-change", icon: Repeat2 },
];
const loadHighlights = loadShowcase([
  ...new Set([...popular, ...featured, ...faqs].map(({ slug }) => slug)),
]);
const descriptions = {
  hardware: "Electronics, prototyping, wiring, and hardware setup.",
  software: "Development environments, dependencies, and integrations.",
  hybrid: "Projects that connect physical devices and software.",
};

function DisciplineArt({ discipline }: { discipline: (typeof disciplines)[number] }) {
  if (discipline === "software")
    return (
      <svg aria-hidden="true" viewBox="0 0 160 92" className="h-full w-full">
        <path d="m24 11 109 6 2 54-109 3z" fill="#203735" stroke="#203735" strokeWidth="2" />
        <path d="m30 16 98 6 1 44-98 3z" fill="#314744" />
        <path d="m21 73 116-3 16 9-119 8-24-9z" fill="#d1d6cc" stroke="#203735" strokeWidth="1.5" />
        <path
          d="m42 30 31 2m-31 9 73 2m-73 8 53 1m-53 10h31"
          fill="none"
          stroke="#e56b3f"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="m81 32 32 1m-21 27h22"
          fill="none"
          stroke="#edf0e5"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  const path =
    discipline === "hardware"
      ? "/projects/embedded-weather-station.jpg"
      : "/projects/autonomous-line-follower-robot.jpg";
  return (
    <img
      src={to(path)}
      alt=""
      width="160"
      height="92"
      loading="lazy"
      className="size-full object-cover"
    />
  );
}

const sectionHeading =
  "font-display text-[clamp(1.375rem,2.1vw,2rem)] font-extrabold leading-tight tracking-tight text-alloy";
const panel = "rounded-lg border border-line bg-white";
const resourceLink =
  "inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-volt-action underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action";
const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-volt-action px-4 text-sm font-semibold text-white transition-colors hover:bg-volt-action-hover motion-reduce:transition-none";

export function ResourceHub() {
  const filters = readKnowledgeFilters(new URLSearchParams(window.location.search));
  const highlights = useCustomerData("resource-highlights", loadHighlights);
  const published = new Map(
    highlights.state.status === "ready"
      ? highlights.state.value.map((entry) => [knowledgeHref(entry), entry])
      : [],
  );
  return (
    <article className="mx-auto grid w-full max-w-337 gap-7 px-4 py-5 text-alloy sm:px-6 sm:py-6 lg:gap-8 lg:px-8">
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
        <form
          action={to("/resources")}
          role="search"
          className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center gap-1 rounded-lg border border-line bg-white p-1.5"
        >
          <label htmlFor="resources-search" className="sr-only">
            Search guides, documentation, or help topics
          </label>
          <Search size={18} aria-hidden="true" className="ms-2 shrink-0 text-alloy" />
          <input
            id="resources-search"
            name="q"
            type="search"
            maxLength={120}
            defaultValue={filters.term}
            placeholder="Search guides, documentation, or help topics…"
            className="h-10 min-w-24 flex-1 rounded-md px-2 text-base outline-offset-0"
          />
          <button className="min-h-10 rounded-md bg-alloy px-4 text-sm font-semibold text-white hover:bg-alloy/90 sm:px-6">
            Search
          </button>
        </form>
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
              <a className={resourceLink} href={to("/resources?q=" + encodeURIComponent(term))}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </section>

      {(filters.term || filters.discipline) && (
        <KnowledgeResults path="/resources" filters={filters} />
      )}

      <section aria-labelledby="resource-topics">
        <h2 id="resource-topics" className={sectionHeading}>
          What can we help you with?
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tracks.map(({ title, body, href, link, icon: Icon }) => (
            <article key={href} className={panel + " flex flex-col items-start p-4"}>
              <Icon size={29} strokeWidth={1.6} aria-hidden="true" />
              <h3 className="mt-2 font-display text-lg font-bold">{title}</h3>
              <p className="mt-1 flex-1 text-sm leading-relaxed">{body}</p>
              <a href={to(href)} className={resourceLink + " mt-1"}>
                {link}
                <ArrowRight size={15} aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </section>

      <div className="grid items-end gap-5 lg:grid-cols-[1.12fr_1fr]">
        <section aria-labelledby="popular-resources">
          <h2 id="popular-resources" className={sectionHeading}>
            Popular resources
          </h2>
          {highlights.state.status === "loading" && (
            <p className="mt-2 text-sm text-muted" role="status">
              Loading highlighted resources…
            </p>
          )}
          {highlights.state.status === "error" && (
            <button type="button" className={resourceLink} onClick={highlights.retry}>
              Reload highlighted resources
            </button>
          )}
          {published.size === 0 && highlights.state.status === "ready" && (
            <a className={resourceLink} href={to("/resources/guides")}>
              Browse project guides
            </a>
          )}
          <ul className="mt-2 divide-y divide-line">
            {popular.map(
              ({ label, href, icon: Icon }) =>
                published.has(href) && (
                  <li key={href}>
                    <a
                      href={to(href)}
                      className="group grid grid-cols-[auto_1fr_auto] items-center gap-3 px-1 py-2.5 hover:bg-mineral-deep"
                    >
                      <span className="rounded bg-mineral-deep p-2">
                        <Icon size={20} aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold wrap-anywhere group-hover:underline">
                          {published.get(href)?.title}
                        </span>
                        <span className="text-xs text-muted">{label}</span>
                      </span>
                      <ArrowRight size={17} className="text-volt-action" aria-hidden="true" />
                    </a>
                  </li>
                ),
            )}
          </ul>
        </section>
        <aside className="grid grid-cols-[auto_1fr] items-start gap-x-4 gap-y-3 rounded-xl bg-alloy p-5 text-white sm:p-6">
          <Ticket size={37} strokeWidth={1.5} className="mt-1" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl font-bold">Need help with an order?</h2>
            <p className="mt-1 max-w-sm text-sm leading-relaxed">
              Get help with your purchase, delivery, or project files.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <a className={primary} href={to("/resources/support?topic=order")}>
                Contact support
              </a>
              <a
                className="inline-flex min-h-11 items-center gap-1.5 text-sm underline underline-offset-4"
                href={to(ticketPath)}
              >
                Track existing ticket <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>
        </aside>
      </div>

      <section aria-labelledby="resource-disciplines" className="border-t border-line pt-5">
        <h2 id="resource-disciplines" className={sectionHeading}>
          Browse by discipline
        </h2>
        <p className="mt-1 text-sm">Find guidance for the kind of project you’re building.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {disciplines.map((discipline) => (
            <article key={discipline} className={panel + " grid gap-3 p-4"}>
              <div className="grid grid-cols-[1fr_32%] items-start gap-2 sm:grid-cols-1 lg:grid-cols-[1fr_32%]">
                <div>
                  <h3 className="font-display text-lg font-bold">{disciplineLabel[discipline]}</h3>
                  <p className="mt-1 text-sm leading-relaxed">{descriptions[discipline]}</p>
                </div>
                <div className="aspect-video overflow-hidden rounded-sm bg-mineral-deep">
                  <DisciplineArt discipline={discipline} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-4">
                <a
                  href={to("/resources/guides?discipline=" + discipline)}
                  className={resourceLink}
                  aria-label={disciplineLabel[discipline] + " guides"}
                >
                  Setup guides <ArrowRight size={15} aria-hidden="true" />
                </a>
                <a
                  href={to("/resources/docs?discipline=" + discipline)}
                  className={resourceLink}
                  aria-label={disciplineLabel[discipline] + " documentation"}
                >
                  Documentation
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {faqs.some(({ slug }) => published.has("/resources/help/articles/" + slug)) && (
        <section aria-labelledby="resource-faqs">
          <h2 id="resource-faqs" className={sectionHeading}>
            Frequently asked questions
          </h2>
          <p className="mt-1 text-sm">
            Quick answers about orders, files, delivery, and project changes.
          </p>
          <div className="mt-3 grid items-start gap-2 sm:grid-cols-2">
            {faqs.map(
              ({ title, slug, icon: Icon }) =>
                published.has("/resources/help/articles/" + slug) && (
                  <details className={panel + " group px-3"} key={slug}>
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
                      <Icon size={19} aria-hidden="true" />
                      <span className="flex-1">{title}</span>
                      <ChevronDown
                        size={17}
                        className="transition-transform group-open:rotate-180 motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="px-1 pb-2">
                      <p className="text-sm wrap-anywhere">
                        {published.get("/resources/help/articles/" + slug)?.summary}
                      </p>
                      <a href={to("/resources/help/articles/" + slug)} className={resourceLink}>
                        Read more <ArrowRight size={15} aria-hidden="true" />
                      </a>
                    </div>
                  </details>
                ),
            )}
          </div>
        </section>
      )}

      {featured.some(({ slug }) => published.has("/resources/guides/" + slug)) && (
        <section aria-labelledby="technical-guides">
          <h2 id="technical-guides" className={sectionHeading}>
            Featured technical guides
          </h2>
          <p className="mt-1 text-sm">
            Practical steps for building, configuring, and testing your project.
          </p>
          <ul className="mt-3 grid gap-2">
            {featured.map(({ slug, discipline }) => {
              const href = "/resources/guides/" + slug;
              const entry = published.get(href);
              return (
                entry && (
                  <li
                    key={slug}
                    className={
                      panel +
                      " grid grid-cols-[4rem_1fr] items-center gap-3 p-2.5 sm:grid-cols-[9rem_1fr_auto] sm:gap-4"
                    }
                  >
                    <div className="aspect-video overflow-hidden rounded bg-mineral-deep">
                      <DisciplineArt discipline={discipline} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-muted">
                        {disciplineLabel[entry.discipline ?? discipline]}
                      </p>
                      <h3 className="mt-0.5 font-display font-bold wrap-anywhere">{entry.title}</h3>
                      <p className="mt-0.5 text-sm wrap-anywhere">{entry.summary}</p>
                    </div>
                    <a
                      href={to(href)}
                      className={resourceLink + " col-start-2 sm:col-start-auto sm:me-4"}
                      aria-label={"Read guide: " + entry.title}
                    >
                      Read guide <ArrowRight size={16} aria-hidden="true" />
                    </a>
                  </li>
                )
              );
            })}
          </ul>
        </section>
      )}

      <aside className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-mineral-deep p-4 sm:gap-5">
        <Headphones size={28} strokeWidth={1.6} aria-hidden="true" />
        <div className="min-w-0 flex-1 basis-44">
          <h2 className="font-display text-lg font-bold">Still need help?</h2>
          <p className="text-sm">Send the support team your question or order reference.</p>
        </div>
        <a className={primary} href={to("/resources/support")}>
          Contact support <ArrowRight size={16} aria-hidden="true" />
        </a>
      </aside>
    </article>
  );
}
