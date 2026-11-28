import { Container } from "@/components/ui/Container";
import { to } from "@/lib/routes";
import {
  AiMlIcon,
  ElectronicsIcon,
  EmbeddedSystemsIcon,
  HybridSolutionsIcon,
  IotSystemsIcon,
  RoboticsIcon,
  SoftwareProjectsIcon,
} from "./category-grid/CategoryIcons";

const categories = [
  {
    name: "IoT Systems",
    icon: IotSystemsIcon,
    href: "/projects?category=iot-electronics",
  },
  {
    name: "Software Projects",
    icon: SoftwareProjectsIcon,
    href: "/projects?category=software-development",
  },
  {
    name: "Embedded Systems",
    icon: EmbeddedSystemsIcon,
    href: "/projects?category=embedded-systems",
  },
  {
    name: "Robotics",
    icon: RoboticsIcon,
    href: "/projects?category=robotics",
  },
  {
    name: "AI / ML Projects",
    icon: AiMlIcon,
    href: "/projects?category=artificial-intelligence-ml",
  },
  {
    name: "Electronics Projects",
    icon: ElectronicsIcon,
    href: "/projects?category=iot-electronics",
  },
  {
    name: "Hybrid Solutions",
    icon: HybridSolutionsIcon,
    href: "/projects?delivery=hybrid",
  },
];

export function CategoryGrid() {
  return (
    <section
      id="categories"
      aria-labelledby="categories-title"
      className="scroll-mt-3 border-b border-alloy/15 bg-mineral py-10 sm:py-14 lg:py-16"
    >
      <Container className="section-reveal">
        {/* Section Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="categories-title"
              className="font-display text-2xl font-bold tracking-[-0.025em] text-alloy sm:text-3xl"
            >
              Explore Project Categories
            </h2>
            <p className="mt-1 font-sans text-xs text-muted sm:text-sm">
              Choose a project domain to explore.
            </p>
          </div>

          <a
            href={to("/projects")}
            className="group inline-flex items-center gap-1.5 font-display text-xs font-semibold text-[#DE5D28] transition-colors duration-150 hover:text-[#C94E1B] sm:text-sm"
          >
            <span>View All Categories</span>
            <span
              aria-hidden="true"
              className="transition-transform duration-150 group-hover:translate-x-1"
            >
              →
            </span>
          </a>
        </div>

        {/* 8-Card Grid: 7 Categories + 1 Browse All Projects Card */}
        <ul className="mt-6 grid grid-cols-1 gap-3.5 sm:mt-8 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {categories.map((c) => {
            const Icon = c.icon;
            return (
              <li key={c.name} className="flex">
                <a
                  href={to(c.href)}
                  className="group flex w-full items-center justify-between rounded-lg border border-alloy/60 bg-white p-3.5 shadow-2xs transition-[transform,border-color,box-shadow,background-color] duration-150 hover:-translate-y-0.5 hover:border-alloy hover:shadow-xs sm:rounded-xl sm:p-4"
                >
                  <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
                    <Icon />
                    {/* Subtle vertical hairline divider */}
                    <span className="h-6 w-px bg-alloy/20 sm:h-7" aria-hidden="true" />
                    <span className="truncate font-display text-xs font-bold text-alloy sm:text-sm">
                      {c.name}
                    </span>
                  </div>

                  <span
                    aria-hidden="true"
                    className="ml-2 shrink-0 font-display text-sm font-semibold text-[#DE5D28] transition-transform duration-150 group-hover:translate-x-1 sm:text-base"
                  >
                    →
                  </span>
                </a>
              </li>
            );
          })}

          {/* 8th Card: Browse all projects */}
          <li className="flex">
            <a
              href={to("/projects")}
              className="group flex w-full items-center justify-between rounded-lg border border-alloy/60 bg-[#E5E7DF] p-3.5 shadow-2xs transition-[transform,border-color,box-shadow,background-color] duration-150 hover:-translate-y-0.5 hover:border-alloy hover:bg-[#DCDFD5] hover:shadow-xs sm:rounded-xl sm:p-4"
            >
              <span className="font-display text-sm font-bold text-alloy sm:text-base">
                Browse all projects
              </span>
              <span
                aria-hidden="true"
                className="ml-2 shrink-0 font-display text-base font-semibold text-[#DE5D28] transition-transform duration-150 group-hover:translate-x-1 sm:text-lg"
              >
                →
              </span>
            </a>
          </li>
        </ul>
      </Container>
    </section>
  );
}
