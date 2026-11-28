import { ChevronDown, Search } from "lucide-react";
import { useState } from "react";
import { Container } from "@/components/ui/Container";
import { to } from "@/lib/routes";

const categoryLinks = [
  {
    label: "Electronics & IoT",
    href: "/projects?category=iot-electronics",
  },
  {
    label: "Software & AI",
    href: "/projects?category=software-development,artificial-intelligence-ml",
  },
  {
    label: "Embedded Systems",
    href: "/projects?category=embedded-systems",
  },
  {
    label: "Robotics",
    href: "/projects?category=robotics",
  },
];

export function HeroSection() {
  const [artworkPending, setArtworkPending] = useState(true);
  return (
    <section
      aria-labelledby="hero-title"
      className="home-hero flex min-h-[calc(100svh-var(--hero-header-offset))] flex-col border-b border-line bg-mineral pt-5 pb-4 sm:pt-9 sm:pb-6 lg:pt-10 lg:pb-7"
    >
      <Container className="flex flex-1 flex-col justify-between gap-5 sm:gap-7 lg:gap-8">
        <div className="my-auto grid items-center gap-5 sm:gap-7 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.9fr)] lg:gap-9 xl:gap-12">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5"></div>
            <h1
              id="hero-title"
              className="mt-2 text-[clamp(1.95rem,5.8vw,3.5rem)] leading-[1.06] font-extrabold tracking-[-0.055em] text-alloy sm:mt-3 lg:text-[clamp(2.5rem,4.25vw,3.875rem)]"
            >
              Ideas become projects.
              <br />
              Projects become <span className="text-volt-text">progress.</span>
            </h1>
            <p className="mt-3 max-w-[55ch] text-base leading-relaxed text-muted sm:mt-4 lg:text-lg">
              Browse ready-made engineering projects in robotics, IoT, embedded systems, software
              and AI, or request a custom build.
            </p>
            <div className="mt-4 flex flex-col gap-2.5 sm:mt-6 sm:flex-row">
              <a
                href={to("/projects")}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-volt-action px-5 py-2.5 text-center font-display text-sm font-bold text-white shadow-xs transition-colors hover:bg-volt-action-hover"
              >
                Explore Projects
              </a>
              <a
                href={to("/custom-project")}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-alloy/30 bg-white/65 px-5 py-2.5 text-center font-display text-sm font-bold text-alloy transition-colors hover:border-alloy hover:bg-white"
              >
                Request Custom Development
              </a>
            </div>
            <form
              action={to("/projects")}
              method="get"
              role="search"
              aria-label="Search projects"
              className="mt-4 flex max-w-2xl items-stretch rounded-lg border border-alloy/40 bg-white shadow-card focus-within:border-alloy focus-within:outline-2 focus-within:outline-volt-action sm:mt-6"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5 ps-3.5">
                <Search aria-hidden="true" className="size-[1.125rem] shrink-0 text-muted" />
                <input
                  name="q"
                  type="search"
                  placeholder="Search projects"
                  aria-label="Search projects, technologies or applications"
                  className="min-h-11 w-full min-w-0 bg-transparent py-2 pe-2 text-base text-alloy placeholder:text-muted focus:outline-none sm:text-sm"
                />
              </div>
              <button
                type="submit"
                aria-label="Search projects"
                className="min-h-11 shrink-0 rounded-e-[0.4375rem] bg-alloy px-3.5 text-sm font-semibold text-white transition-colors hover:bg-alloy-soft focus-visible:-outline-offset-4 focus-visible:outline-white sm:px-5"
              >
                Search
              </button>
            </form>
          </div>

          <div className="home-hero-image relative mx-auto w-full max-w-[18.5rem] translate-y-4 sm:max-w-[29rem] lg:max-w-none lg:translate-y-6">
            {artworkPending && (
              <div
                aria-hidden="true"
                className="loading-placeholder pointer-events-none absolute inset-0 rounded-lg"
              />
            )}
            <img
              src={to("/workbench/monochrome-electronics-kit-and-robot.webp")}
              width={1636}
              height={961}
              fetchPriority="high"
              onLoad={() => setArtworkPending(false)}
              onError={() => setArtworkPending(false)}
              alt="Illustrated electronics kit, microcontroller board, gas sensor and wheeled robot prototype"
              className="relative h-auto w-full object-contain"
            />
          </div>
        </div>

        <nav
          aria-label="Quick category navigation"
          className="flex flex-col border-t border-line pt-2 lg:flex-row lg:items-center lg:justify-between lg:gap-5"
        >
          <a
            href={to("/#categories")}
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md pe-2 text-sm font-bold text-alloy underline-offset-4 hover:underline"
          >
            Browse categories <ChevronDown aria-hidden="true" className="size-4 text-volt-text" />
          </a>
          <ul className="grid grid-cols-2 gap-x-2 sm:grid-cols-4 lg:flex lg:gap-3">
            {categoryLinks.map(({ label, href }) => (
              <li key={label}>
                <a
                  href={to(href)}
                  className="inline-flex min-h-11 w-full items-center rounded-md px-2 text-sm font-medium text-alloy transition-colors hover:bg-white hover:text-volt-text lg:px-3"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </section>
  );
}
