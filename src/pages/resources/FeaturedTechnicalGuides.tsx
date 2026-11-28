import { ArrowRight, BookOpen } from "lucide-react";
import { useState } from "react";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { to } from "@/lib/routes";
import { disciplineLabel, resourceLibraryRoutes } from "@/resources/model";
import { loadFeaturedGuides } from "@/resources/repository";
import { useResourceQuery } from "@/resources/use-resource-query";

const images = {
  "sensor-integration": {
    src: "/projects/embedded-weather-station.jpg",
    alt: "Weather station circuit board with wired sensors and a display",
  },
  "integrate-a-hybrid-build": {
    src: "/projects/autonomous-line-follower-robot.jpg",
    alt: "Wheeled robot with a microcontroller and a front sensor array",
  },
} as const;

function GuideThumbnail({ slug }: { slug: string }) {
  const [failed, setFailed] = useState(false);
  const image = images[slug as keyof typeof images];
  if (image && !failed) {
    return (
      <img
        src={to(image.src)}
        alt={image.alt}
        width={160}
        height={90}
        loading="lazy"
        decoding="async"
        className="size-full object-cover"
        onError={() => setFailed(true)}
      />
    );
  }
  if (slug === "development-environment") {
    return (
      <svg
        role="img"
        aria-label="Laptop with code in an editor"
        viewBox="0 0 160 92"
        className="size-full"
      >
        <path d="m24 11 109 6 2 54-109 3z" className="fill-alloy stroke-alloy" strokeWidth="2" />
        <path d="m30 16 98 6 1 44-98 3z" className="fill-alloy-soft" />
        <path
          d="m21 73 116-3 16 9-119 8-24-9z"
          className="fill-line stroke-alloy"
          strokeWidth="1.5"
        />
        <path
          d="m42 30 31 2m-31 9 73 2m-73 8 53 1m-53 10h31"
          className="fill-none stroke-volt"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="m81 32 32 1m-21 27h22"
          className="fill-none stroke-mineral"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return <BookOpen className="size-6 text-muted" aria-hidden="true" />;
}

const row =
  "grid min-h-28 grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-x-3 gap-y-1 rounded-lg border border-line bg-white p-2.5 sm:min-h-24 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-center sm:gap-x-4";
const thumbnail =
  "row-span-2 grid aspect-video w-full place-items-center overflow-hidden rounded-sm bg-mineral-deep sm:row-span-1";
const action =
  "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-volt-text underline-offset-4 hover:underline";

export function FeaturedTechnicalGuides() {
  const { state, retry } = useResourceQuery(loadFeaturedGuides);
  return (
    <section aria-labelledby="technical-guides">
      <h2
        id="technical-guides"
        className="font-display text-[clamp(1.375rem,2.1vw,2rem)] font-extrabold leading-tight tracking-tight"
      >
        Featured technical guides
      </h2>
      <p className="mt-1 text-sm">
        Practical engineering guides to help you set up, understand, customize, and troubleshoot
        your projects.
      </p>
      {state.status === "loading" && (
        <>
          <p className="sr-only" role="status">
            Loading featured guides…
          </p>
          <div className="mt-3 grid gap-2" aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <div className={row} key={index}>
                <span className={thumbnail} />
                <span className="grid gap-2 py-2">
                  <span className="h-3 w-1/3 rounded-xs bg-mineral-deep" />
                  <span className="h-4 w-2/3 rounded-xs bg-mineral-deep" />
                  <span className="h-3 w-3/4 rounded-xs bg-mineral-deep" />
                </span>
                <span className="col-start-2 h-3 w-20 rounded-xs bg-mineral-deep sm:col-start-auto" />
              </div>
            ))}
          </div>
        </>
      )}
      {state.status === "error" && (
        <div role="alert" className="mt-3 rounded-lg border border-line bg-white px-3 pt-2 text-sm">
          <p>Featured guides are temporarily unavailable.</p>
          <button type="button" className={action} onClick={retry}>
            Try again
          </button>
        </div>
      )}
      {state.status === "ready" &&
        (state.value.length ? (
          <ul role="list" className="mt-3 grid gap-2">
            {state.value.map((guide) => (
              <li key={guide.slug}>
                <article>
                  <ResourceLink
                    href={guide.href}
                    aria-label={"Read guide: " + guide.title}
                    className={
                      row +
                      " group hover:border-alloy/60 motion-safe:transition-colors motion-safe:duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2"
                    }
                  >
                    <div className={thumbnail}>
                      <GuideThumbnail slug={guide.slug} />
                    </div>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                        <span className="rounded-xs bg-mineral-deep px-1.5 font-semibold text-alloy">
                          {disciplineLabel[guide.discipline]}
                        </span>
                        {guide.readingMinutes !== null && (
                          <span>{guide.readingMinutes} min read</span>
                        )}
                      </p>
                      <h3 className="mt-1 font-display text-sm leading-tight font-extrabold wrap-anywhere sm:text-base">
                        {guide.title}
                      </h3>
                      <p className="mt-1 text-sm leading-snug text-muted wrap-anywhere">
                        {guide.summary}
                      </p>
                    </div>
                    <span
                      className={
                        action +
                        " col-start-2 sm:col-start-auto sm:me-2 group-hover:underline group-focus-visible:underline"
                      }
                    >
                      Read guide <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
                    </span>
                  </ResourceLink>
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3 rounded-lg border border-line bg-white px-3 pt-2 text-sm">
            <p role="status">There are no published featured guides yet.</p>
            <ResourceLink href={resourceLibraryRoutes.guide} className={action}>
              Browse project guides
            </ResourceLink>
          </div>
        ))}
    </section>
  );
}
