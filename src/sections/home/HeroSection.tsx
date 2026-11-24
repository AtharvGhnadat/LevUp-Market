import { Search } from "lucide-react";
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
  const [query, setQuery] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      window.location.href = to(`/projects?q=${encodeURIComponent(trimmed)}`);
    } else {
      window.location.href = to("/projects");
    }
  }

  return (
    <section
      aria-labelledby="hero-title"
      className="relative border-b border-alloy/15 bg-mineral pt-7 pb-7 sm:pt-9 sm:pb-9 lg:pt-11 lg:pb-10"
    >
      <Container>
        <div className="mx-auto flex max-w-4xl flex-col items-center">
          {/* Eyebrow with flanking technical hairlines */}
          <div className="flex w-full items-center justify-center gap-2 sm:gap-6">
            <span
              className="h-px w-6 flex-1 max-w-[60px] bg-alloy/25 sm:w-12 sm:max-w-[140px]"
              aria-hidden="true"
            />
            <span className="shrink-0 font-mono text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-alloy/90 sm:text-xs sm:tracking-[0.2em]">
              LEVUP PROJECTS <span className="mx-1 font-normal text-alloy/40">/</span> ENGINEERING
              MARKETPLACE
            </span>
            <span
              className="h-px w-6 flex-1 max-w-[60px] bg-alloy/25 sm:w-12 sm:max-w-[140px]"
              aria-hidden="true"
            />
          </div>

          {/* Main Hero Headline */}
          <h1
            id="hero-title"
            className="mt-4 text-center font-display text-3xl font-bold leading-[1.08] tracking-[-0.035em] text-alloy sm:mt-5 sm:text-5xl sm:leading-[1.06] md:text-[3.85rem] lg:text-[4.25rem]"
          >
            Ideas become projects.
            <br />
            Projects become <span className="text-[#DE5D28]">progress.</span>
          </h1>

          {/* Subheading Copy */}
          <p className="mx-auto mt-3 max-w-xl text-center font-sans text-xs leading-relaxed text-muted sm:mt-4 sm:text-sm lg:text-[0.9375rem]">
            Discover ready-made engineering projects or commission a custom build—designed for
            learning, research and real-world applications.
          </p>

          {/* Call-to-Action Buttons */}
          <div className="mt-5 flex w-full flex-col items-center justify-center gap-2.5 sm:mt-6 sm:w-auto sm:flex-row sm:gap-3.5">
            <a
              href={to("/projects")}
              className="inline-flex w-full items-center justify-center rounded-md bg-[#DE5D28] px-6 py-2.5 font-display text-xs font-semibold tracking-tight text-white shadow-xs transition-colors duration-150 hover:bg-[#C94E1B] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE5D28] sm:w-auto sm:px-7 sm:py-3 sm:text-sm"
            >
              Explore Projects
            </a>
            <a
              href={to("/custom-project")}
              className="inline-flex w-full items-center justify-center rounded-md border border-alloy/80 bg-white/70 px-5 py-2.5 font-display text-xs font-semibold tracking-tight text-alloy transition-colors duration-150 hover:border-alloy hover:bg-white active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-alloy sm:w-auto sm:bg-transparent sm:px-6 sm:py-3 sm:text-sm"
            >
              Request Custom Development
            </a>
          </div>

          {/* Search Box */}
          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="Search projects"
            className="mt-6 flex w-full max-w-3xl items-center overflow-hidden rounded-md border border-alloy/70 bg-white shadow-xs focus-within:border-alloy focus-within:ring-2 focus-within:ring-[#DE5D28]/25 sm:mt-7"
          >
            <div className="flex flex-1 items-center pl-3 sm:pl-4">
              <Search
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-alloy/60 sm:h-4.5 sm:w-4.5"
                strokeWidth={1.85}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects, technologies or applications"
                aria-label="Search projects, technologies or applications"
                className="w-full bg-transparent px-2.5 py-2.5 font-sans text-xs text-alloy placeholder:text-muted/75 focus:outline-none sm:px-3 sm:py-3 sm:text-sm md:text-[0.875rem]"
              />
            </div>
            <button
              type="submit"
              className="shrink-0 bg-alloy px-4 py-2.5 font-display text-xs font-semibold tracking-wide text-white transition-colors duration-150 hover:bg-alloy-soft focus-visible:outline-none sm:px-6 sm:py-3 sm:text-xs"
            >
              Search projects
            </button>
          </form>

          {/* Category Navigation Strip */}
          <div className="mt-7 w-full border-t border-alloy/25 pt-1.5 sm:mt-8 sm:pt-2">
            <nav aria-label="Quick category navigation">
              <ul className="grid grid-cols-2 sm:grid-cols-4">
                {categoryLinks.map((item, index) => (
                  <li
                    key={item.label}
                    className={`flex items-center justify-center ${
                      index % 2 === 0 ? "border-r border-alloy/20" : ""
                    } ${index < 2 ? "border-b border-alloy/20 sm:border-b-0" : ""} ${
                      index === 1 ? "sm:border-r sm:border-alloy/20" : ""
                    } ${index === 2 ? "sm:border-r sm:border-alloy/20" : ""}`}
                  >
                    <a
                      href={to(item.href)}
                      className="group flex w-full items-center justify-center gap-1.5 py-2.5 px-2 font-display text-xs font-semibold text-alloy transition-colors duration-150 hover:text-[#DE5D28] sm:gap-2 sm:px-3 sm:text-xs md:text-sm"
                    >
                      <span>{item.label}</span>
                      <span
                        aria-hidden="true"
                        className="text-alloy/50 transition-transform duration-150 group-hover:translate-x-1 group-hover:text-[#DE5D28]"
                      >
                        →
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </Container>
    </section>
  );
}
