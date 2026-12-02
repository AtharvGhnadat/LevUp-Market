import { ArrowRight } from "lucide-react";
import { ResourceLink } from "@/components/layout/ResourceLink";
import {
  disciplineLabel,
  disciplines,
  filterHref,
  resourceLibraryRoutes,
  type Discipline,
  type KnowledgeFilters,
} from "@/resources/model";

const disciplineCards = {
  hardware: {
    description:
      "Resources for electronics, circuit design, components, assembly, testing, and hardware implementation.",
    outline:
      "M19 20h82v42H19zM38 33h22v16H38zM27 35h11m-11 6h11m-11 6h11m22-12h7l7-7h12m-26 13h29m-29 6h7l7 7h12M27 20v-5m11 5v-5m11 5v-5m11 5v-5m11 5v-5m11 5v-5m11 5v-5M27 62v5m11-5v5m11-5v5m11-5v5m11-5v5m11-5v5m11-5v5",
    accent: "M88 28h3m-1 13h3m-5 13h3M44 39h10v4H44z",
  },
  software: {
    description:
      "Guides for software development, environment setup, dependencies, configuration, and deployment.",
    outline:
      "M24 16h72v43H24zM31 23h58v29H31zM24 59l-9 8h90l-9-8M50 63h20M47 30l-7 6 7 6m26-12 7 6-7 6",
    accent: "m64 29-8 15M84 19h5m-58 0h5",
  },
  hybrid: {
    description:
      "Resources for projects combining hardware and software, including integration, communication, and system testing.",
    outline:
      "M14 28h29v26H14zM22 34h13v14H22zM18 28v-6m10 6v-6m10 6v-6M18 54v6m10-6v6m10-6v6M76 24h31v30H76zM81 30h21v17H81zM91 54v7m-10 0h20M43 36h11l10-9h12m-33 20h11l10 9h7",
    accent: "m88 36-3 3 3 3m7-6 3 3-3 3M48 41h3m5 0h3m5 0h3m5 0h4",
  },
} satisfies Record<Discipline, { description: string; outline: string; accent: string }>;

const action =
  "inline-flex min-h-11 items-center gap-1.5 text-sm leading-snug font-semibold text-volt-text underline-offset-4 hover:underline focus-visible:underline";

export function ProjectDisciplineCards() {
  return (
    <section aria-labelledby="resource-disciplines" className="border-t border-line pt-5">
      <h2
        id="resource-disciplines"
        className="font-display text-[clamp(1.375rem,2.1vw,2rem)] leading-tight font-extrabold tracking-tight text-alloy"
      >
        Browse by Project Discipline
      </h2>
      <p className="mt-1 text-sm">Find guides and technical references for your build.</p>
      <ul role="list" className="mt-3 grid gap-3 lg:grid-cols-3">
        {disciplines.map((discipline) => {
          const name = disciplineLabel[discipline];
          const descriptionId = "discipline-" + discipline + "-description";
          const card = disciplineCards[discipline];
          const filters: KnowledgeFilters = {
            term: "",
            kind: null,
            discipline,
            page: 1,
            helpTopic: null,
          };
          return (
            <li
              key={discipline}
              className="relative isolate flex min-w-0 flex-col gap-2 rounded-lg border border-line bg-white px-3 pt-3 pb-1 hover:border-alloy/60 motion-safe:transition-colors motion-safe:duration-150 sm:px-4 sm:pt-4"
            >
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_clamp(4rem,22vw,7rem)] items-center gap-2 lg:grid-cols-[minmax(0,1fr)_clamp(4rem,7vw,7rem)]">
                <div className="min-w-0">
                  <h3 className="font-display text-base leading-tight font-extrabold sm:text-lg">
                    {name}{" "}
                    {discipline === "hybrid" && (
                      <span className="mt-0.5 block font-sans text-xs font-medium text-muted">
                        Hardware + Software
                      </span>
                    )}
                  </h3>
                  <p id={descriptionId} className="mt-1 text-sm leading-snug text-alloy">
                    {card.description}
                  </p>
                </div>
                <svg
                  className="aspect-[120/82] w-full rounded-sm bg-mineral"
                  viewBox="0 0 120 82"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={card.outline} />
                  <path className="stroke-volt" d={card.accent} />
                </svg>
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-x-3">
                <ResourceLink
                  href={filterHref(resourceLibraryRoutes.guide, filters)}
                  aria-describedby={descriptionId}
                  className={
                    action +
                    " before:absolute before:inset-0 before:rounded-lg focus-visible:outline-none focus-visible:before:outline-2 focus-visible:before:outline-offset-2 focus-visible:before:outline-volt-action"
                  }
                >
                  {name} guides <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
                </ResourceLink>
                <ResourceLink
                  href={filterHref(resourceLibraryRoutes.doc, filters)}
                  aria-label={name + " documentation"}
                  className={"relative z-10 " + action}
                >
                  Documentation
                </ResourceLink>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
