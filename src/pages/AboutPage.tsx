import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { to } from "@/lib/routes";

function RoverDrawing() {
  return (
    <svg viewBox="0 0 600 372" className="block w-full" role="img" aria-labelledby="rover-title">
      <title id="rover-title">
        Engineering illustration of a two-wheel rover with an ultrasonic sensor and controller
        boards
      </title>
      <g fill="none" stroke="#adb8ad" strokeWidth="1">
        <ellipse cx="313" cy="266" rx="248" ry="69" strokeDasharray="4 7" />
        <path d="M58 267h502M309 38v304M76 304h73l22-22M479 95h62v26" />
        <circle cx="76" cy="304" r="3" />
        <circle cx="541" cy="122" r="3" />
      </g>
      <g stroke="#203735" strokeWidth="2" strokeLinejoin="round">
        <g transform="translate(160 225) rotate(-18)">
          <rect x="-38" y="-61" width="62" height="122" rx="29" fill="#1b2f2d" />
          <ellipse cx="18" rx="32" ry="58" fill="#334d47" />
          <ellipse cx="19" rx="23" ry="43" fill="#dc8c48" />
          <ellipse cx="19" rx="9" ry="17" fill="#f1d1a4" />
          <path d="M-29-39h18m-24 17h17m-18 18h17m-17 18h17m-12 18h17m-7 16h16" stroke="#86988e" />
        </g>
        <path d="m157 227 197-73 117 58-201 78Z" fill="#45635a" />
        <path d="M157 227v12l113 64 201-78v-13L270 290Z" fill="#263f39" />
        <path d="m201 194 146-54 99 49-151 58Z" fill="#f2e5cd" />
        <path d="M201 194v12l94 53 151-58v-12l-151 58Z" fill="#b78556" />
        <path d="M218 199v25m157-64v23m47 16v27m-130 11v32" stroke="#b78a60" strokeWidth="6" />
        <path d="m239 183 104-39 69 35-104 40Z" fill="#27736b" />
        <path d="m278 180 43-16 24 13-42 18Z" fill="#233b37" stroke="#acc2a5" />
        <path d="m249 184 23-9m-14 14 20-8m39 21 28-11m8-34 13 7m-10 7 23-9" stroke="#d5e1b7" />
        <path
          d="M345 156c17-39 28-100-38-104-30-2-45 16-51 42"
          stroke="#df6742"
          strokeWidth="4"
          fill="none"
        />
        <path
          d="M359 165c32-51 28-98-18-105-33-5-57 11-64 32"
          stroke="#d49a4d"
          strokeWidth="4"
          fill="none"
        />
        <path
          d="M370 170c26-29 42-75 9-94-26-15-56-1-72 22"
          stroke="#397d77"
          strokeWidth="4"
          fill="none"
        />
        <path d="m237 100 91-26 7 61-91 26Z" fill="#2d6d62" />
        <path d="m243 109 84-24 4 42-84 24Z" fill="#253e39" />
        <g fill="#f1e8d2" strokeWidth="3">
          <ellipse cx="263" cy="124" rx="17" ry="21" transform="rotate(-17 263 124)" />
          <ellipse cx="310" cy="111" rx="17" ry="21" transform="rotate(-17 310 111)" />
        </g>
        <g fill="#324d47">
          <ellipse cx="263" cy="124" rx="10" ry="14" />
          <ellipse cx="310" cy="111" rx="10" ry="14" />
        </g>
        <g transform="translate(434 238) rotate(-16)">
          <rect x="-48" y="-63" width="70" height="126" rx="30" fill="#1b2f2d" />
          <ellipse cx="21" rx="37" ry="63" fill="#39534c" />
          <ellipse cx="22" rx="28" ry="48" fill="#df944d" />
          <ellipse cx="22" rx="11" ry="19" fill="#f6d7ac" />
          <path d="M-36-43h19m-25 17h18m-21 18h19m-19 18h19m-16 18h18m-12 18h17" stroke="#86988e" />
        </g>
        <path d="m91 285 91-25 55 29-92 31Z" fill="#327a72" />
        <path d="m106 282 26-8 22 11-26 8Zm53 9 23-7 17 8-23 8Z" fill="#e3e6d0" />
        <path d="m192 290 15-5m-50 20 30-10m-36-22 25-7" stroke="#d4dcb8" />
        <path d="m454 300 75-27 42 22-77 28Z" fill="#658052" />
        <path d="m478 299 29-10 17 9-28 10Z" fill="#2a3d32" stroke="#e0d1a7" />
        <path d="m494 315 43-16m-27-15 19-7" stroke="#ddd1a9" />
      </g>
    </svg>
  );
}

const purchasePaths = [
  {
    id: "about-catalog",
    title: "Ready-made projects",
    description:
      "Start with an existing design. Compare the package price, delivery format, and included files or hardware to see if it fits your requirements.",
    href: "/projects?type=ready-made",
    action: "Browse ready-made projects",
  },
  {
    id: "about-custom",
    title: "Custom development",
    description:
      "Bring your requirements, deadline, and constraints. We’ll review the brief and propose the scope, timing, and price before work begins.",
    href: "/custom-project",
    action: "Start a custom brief",
  },
];

const packageDetails = [
  [
    "Files and hardware",
    "Check for source code, diagrams, setup instructions, and any physical parts listed in the package.",
  ],
  [
    "Delivery",
    "Confirm whether you’ll receive digital files, a hardware kit, or both. Check the delivery timing for the package you choose.",
  ],
  [
    "Support and revisions",
    "Review the support period and included revisions so you know what help is available after delivery.",
  ],
];

const sectionWidth = "mx-auto w-full max-w-7xl px-4 sm:px-8 lg:px-12";
const sectionHeading =
  "font-display text-2xl leading-tight font-semibold tracking-tight text-alloy sm:text-3xl";
const textLink =
  "inline-flex min-h-11 max-w-full items-center gap-2 text-sm font-semibold text-volt-text underline-offset-4 hover:underline";

export function AboutPage() {
  return (
    <article className="bg-mineral text-alloy">
      <div className={sectionWidth}>
        <nav aria-label="Breadcrumb" className="pt-5 text-sm text-muted sm:pt-7">
          <a href={to("/")} className="underline-offset-4 hover:text-alloy hover:underline">
            Home
          </a>
          <span aria-hidden="true" className="mx-2">
            /
          </span>
          <span aria-current="page">About us</span>
        </nav>

        <section
          aria-labelledby="about-title"
          className="grid min-w-0 items-center gap-6 pb-8 pt-6 sm:gap-8 sm:py-9 md:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-14 lg:py-12"
        >
          <div className="min-w-0">
            <h1
              id="about-title"
              className="max-w-[17ch] text-balance font-display text-[clamp(2rem,4vw,3.75rem)] leading-[1.08] font-semibold tracking-[-0.045em]"
            >
              Engineering projects with a clear scope.
            </h1>
            <p className="mt-4 max-w-[47ch] text-base leading-relaxed text-muted lg:text-lg">
              LevUp Projects is a marketplace for documented builds in robotics, electronics, and
              software. Find a ready-made project that fits your needs or ask us to scope a custom
              build.
            </p>
            <ButtonLink href={to("/projects")} className="mt-5 sm:mt-6">
              Browse projects <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </ButtonLink>
          </div>

          <figure className="min-w-0 overflow-hidden rounded-xl border border-alloy/20 bg-white/65">
            <div className="bg-mineral-deep/60 px-2 sm:px-4">
              <RoverDrawing />
            </div>
            <figcaption className="flex flex-wrap items-center justify-between gap-x-4 border-t border-line px-3 py-2 sm:px-4">
              <span>
                <span className="block text-xs text-muted">Illustrated example</span>
                <span className="block text-sm font-semibold">Sensor-controlled rover</span>
              </span>
              <a href={to("/projects?category=robotics")} className={textLink}>
                Explore robotics <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
              </a>
            </figcaption>
          </figure>
        </section>

        <section aria-labelledby="about-paths" className="border-y border-alloy/20 py-7 sm:py-9">
          <h2 id="about-paths" className={sectionHeading}>
            Choose how to start
          </h2>
          <div className="mt-5 grid divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
            {purchasePaths.map(({ id, title, description, href, action }) => (
              <div
                key={id}
                id={id}
                className="min-w-0 pt-4 first:pt-0 md:pt-0 md:first:pe-8 md:last:ps-8 lg:first:pe-10 lg:last:ps-10"
              >
                <h3 className="font-display text-lg font-semibold">{title}</h3>
                <p className="mt-2 max-w-[48ch] text-sm leading-relaxed text-muted sm:text-base">
                  {description}
                </p>
                <a href={to(href)} className={`${textLink} mt-1`}>
                  {action} <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            ))}
          </div>
        </section>

        <section
          id="about-documentation"
          aria-labelledby="about-package"
          className="grid gap-4 py-7 sm:gap-6 sm:py-9 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12"
        >
          <div className="min-w-0">
            <h2 id="about-package" className={sectionHeading}>
              Before you choose a package
            </h2>
            <a href={to("/resources/project-guidelines")} className={`${textLink} mt-1.5`}>
              Read the project guide <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
          <dl className="min-w-0 divide-y divide-line border-y border-line">
            {packageDetails.map(([label, description]) => (
              <div
                key={label}
                className="grid min-w-0 gap-1 py-3 sm:grid-cols-[minmax(0,0.65fr)_minmax(0,1.35fr)] sm:gap-4"
              >
                <dt className="text-sm font-semibold text-alloy">{label}</dt>
                <dd className="text-sm leading-relaxed text-muted">{description}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </article>
  );
}
