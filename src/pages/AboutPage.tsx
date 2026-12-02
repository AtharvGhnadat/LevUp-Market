import { ArrowRight, CheckSquare, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { to } from "@/lib/routes";
import {
  HardwareDisciplineArtwork,
  HeroExplodedKitArtwork,
  HybridDisciplineArtwork,
  ProvideCustomIcon,
  ProvideMarketplaceIcon,
  ProvideSupportIcon,
  PurposeEnclosureArtwork,
  SoftwareDisciplineArtwork,
  WorkflowDefineArtwork,
  WorkflowDeliverArtwork,
  WorkflowDiscoverArtwork,
  WorkflowSetupArtwork,
  type HeroKitLayer,
  type PurposeLayer,
} from "./about/AboutArtworks";
import "./about.css";

const containerClass = "mx-auto w-full max-w-337 px-4 sm:px-6 lg:px-8";

const layerDetails: Record<HeroKitLayer, { label: string; detail: string }> = {
  pcb: {
    label: "PCB / Controller",
    detail: "MCU board, pinout tables & Gerber files",
  },
  sensors: {
    label: "Sensors / I/O",
    detail: "Tested sensor modules & peripheral wiring",
  },
  code: {
    label: "Source Code (Documented)",
    detail: "Commented firmware & host scripts ready to run",
  },
  guides: {
    label: "Circuit & Setup Guides",
    detail: "Wiring schematics, BOM & flashing instructions",
  },
};

const kitContents: Array<{
  id: HeroKitLayer;
  index: string;
  label: string;
  detail: string;
}> = [
  {
    id: "pcb",
    index: "01",
    label: "PCB / Controller",
    detail: layerDetails.pcb.detail,
  },
  {
    id: "sensors",
    index: "02",
    label: "Sensors / I/O",
    detail: layerDetails.sensors.detail,
  },
  {
    id: "code",
    index: "03",
    label: "Source Code (Documented)",
    detail: layerDetails.code.detail,
  },
  {
    id: "guides",
    index: "04",
    label: "Circuit & Setup Guides",
    detail: layerDetails.guides.detail,
  },
];

const purposeLayerDetails: Record<PurposeLayer, string> = {
  lid: "Acrylic top cover with corner fastener alignment",
  pcb: "Verified controller PCB with active telemetry status LED",
  posts: "Hexagonal standoffs maintaining board isolation clearance",
  base: "Cutaway base enclosure with external USB & power port openings",
};

const capabilities = [
  {
    title: "Project marketplace",
    description:
      "Ready-to-use engineering projects with code, circuit, documentation and build guidance.",
    icon: ProvideMarketplaceIcon,
  },
  {
    title: "Custom engineering",
    description:
      "Requirement-based project development with a clear scope, deliverables and timeline.",
    icon: ProvideCustomIcon,
  },
  {
    title: "Implementation support",
    description:
      "Practical guidance to build, run and adapt the project for your intended use case.",
    icon: ProvideSupportIcon,
  },
] as const;

const workflowSteps = [
  {
    step: "01",
    shortLabel: "Discover",
    telemetryCode: "scope.check",
    title: "Discover scope",
    description: "Share your need or explore existing projects to find the right fit.",
    statusText: "Evaluating hardware & software constraints",
    artwork: WorkflowDiscoverArtwork,
  },
  {
    step: "02",
    shortLabel: "Define",
    telemetryCode: "edition.lock",
    title: "Select edition / define requirements",
    description: "Choose a project edition or define a custom scope, features and deliverables.",
    statusText: "Locking deliverables, interfaces & milestones",
    artwork: WorkflowDefineArtwork,
  },
  {
    step: "03",
    shortLabel: "Deliver",
    telemetryCode: "bundle.ready",
    title: "Delivery & documentation",
    description:
      "Receive the project package (code, circuit, documentation and build instructions).",
    statusText: "Provisioning source code, schematics & kit",
    artwork: WorkflowDeliverArtwork,
  },
  {
    step: "04",
    shortLabel: "Setup",
    telemetryCode: "bench.verify",
    title: "Setup guidance",
    description: "Follow step-by-step instructions to set up, run and customize your project.",
    statusText: "Running first-boot & sensor calibration",
    artwork: WorkflowSetupArtwork,
  },
] as const;

const disciplineColumns = [
  {
    label: "Hardware",
    href: "/projects?category=iot-electronics",
    action: "Explore hardware",
    description:
      "Tangible, build-ready projects using microcontrollers, sensors, actuators and electronic circuits.",
    artwork: HardwareDisciplineArtwork,
  },
  {
    label: "Software",
    href: "/projects?category=software-development",
    action: "Explore software",
    description:
      "Application and control software, including firmware, desktop tools and web interfaces to run and extend your project.",
    artwork: SoftwareDisciplineArtwork,
  },
  {
    label: "Hybrid",
    href: "/projects?category=embedded-systems",
    action: "Explore hybrid",
    description:
      "Integrated solutions that combine hardware and software for complete, real-world functionality.",
    artwork: HybridDisciplineArtwork,
  },
] as const;

const expectations = [
  {
    title: "Scoped deliverables",
    description:
      "A clearly defined package of code, circuit/schematics, documentation and build instructions.",
  },
  {
    title: "File access after checkout",
    description: "Project files are available for download immediately after a verified purchase.",
  },
  {
    title: "Edition-specific scope",
    description:
      "Each project may have multiple editions (e.g., Pro, Elite, or Ultimate) with different features and deliverables.",
  },
  {
    title: "Optional hardware logistics",
    description:
      "Select projects offer the option to receive required hardware components, shipped within India.",
  },
] as const;

const vernierTickCount = 25;

function RevealSection({
  id,
  ariaLabelledBy,
  className,
  children,
  immediate = false,
}: {
  id?: string;
  ariaLabelledBy?: string;
  className?: string;
  children: ReactNode;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(immediate);

  useEffect(() => {
    if (immediate || visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0, rootMargin: "160px 0px 160px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [immediate, visible]);

  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={ariaLabelledBy}
      data-visible={visible ? "true" : "false"}
      className={cn("about-reveal-section", className)}
    >
      {children}
    </section>
  );
}

export function AboutPage() {
  const [hoveredLayer, setHoveredLayer] = useState<HeroKitLayer | null>(null);
  const [sequenceLayer, setSequenceLayer] = useState<HeroKitLayer | null>(null);
  const [kitHovered, setKitHovered] = useState(false);
  const [kitPinned, setKitPinned] = useState(false);
  const hoverCloseTimer = useRef<number | null>(null);
  const [purposeLayer, setPurposeLayer] = useState<PurposeLayer | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const workflowRef = useRef<HTMLDivElement>(null);
  const [workflowInView, setWorkflowInView] = useState(false);

  const kitOpen = kitHovered || kitPinned;

  const handleKitHover = (next: boolean) => {
    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
    if (next) {
      setKitHovered(true);
      return;
    }
    hoverCloseTimer.current = window.setTimeout(() => {
      setKitHovered(false);
      setHoveredLayer(null);
      hoverCloseTimer.current = null;
    }, 220);
  };

  useEffect(() => {
    return () => {
      if (hoverCloseTimer.current !== null) {
        window.clearTimeout(hoverCloseTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    const node = workflowRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setWorkflowInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        setWorkflowInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !workflowInView) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveStep((current) => (current + 1) % workflowSteps.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [playing, workflowInView]);

  const activeHeroLayer = hoveredLayer ?? sequenceLayer;
  const activeStepMeta = workflowSteps[activeStep]!;
  const progressRatio = activeStep / (workflowSteps.length - 1);

  return (
    <article className="bg-mineral text-alloy">
      {/* ─── Band 1: Calm Editorial About Spread + One Interactive LevUp Kit Object ─── */}
      <RevealSection
        immediate
        ariaLabelledBy="about-title"
        className="about-hero overflow-hidden border-b border-line bg-mineral pt-3 pb-5 sm:pt-4 sm:pb-6 lg:flex lg:min-h-[calc(100svh-var(--about-header-offset))] lg:flex-col lg:py-4 xl:py-6"
      >
        <div className={cn(containerClass, "flex flex-1 flex-col")}>
          {/* Quiet Sentence-Case Dossier Line */}
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 sm:mb-3">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-medium text-volt-text">About LevUp</span>
              <span aria-hidden="true" className="h-[1.5px] w-6 bg-volt-action" />
            </div>
            <p className="font-mono text-xs text-muted">
              Engineering marketplace and studio, India
            </p>
          </div>

          <div className="my-auto grid min-w-0 items-center gap-5 py-1 lg:grid-cols-12 lg:gap-8 xl:gap-10">
            {/* Left Editorial Narrative & Compact 2x2 Deliverable Index */}
            <div className="min-w-0 lg:col-span-5">
              <h1
                id="about-title"
                className="max-w-[20ch] font-display text-[clamp(1.5rem,2.3vw,2.25rem)] leading-[1.12] font-semibold tracking-[-0.025em] text-alloy"
              >
                Engineering projects, made ready for the real world.
              </h1>

              <p className="mt-2.5 max-w-[46ch] text-[0.8125rem] leading-relaxed text-alloy-soft sm:text-sm">
                LevUp Projects is an India-based engineering project marketplace and development
                brand. We deliver documented hardware, software, and hybrid systems alongside scoped
                custom engineering.
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1">
                <a
                  href={to("/projects")}
                  className="group inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-volt-text underline decoration-volt-action/45 underline-offset-4 transition-colors duration-150 hover:text-volt-action-hover hover:decoration-volt-action focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
                >
                  <span>Explore projects</span>
                  <ArrowRight
                    size={15}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="transition-transform duration-150 group-hover:translate-x-0.5"
                  />
                </a>
                <a
                  href={to("/custom-project")}
                  className="group inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-alloy underline decoration-alloy/25 underline-offset-4 transition-colors duration-150 hover:decoration-alloy focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
                >
                  <span>Request a custom build</span>
                  <ArrowRight
                    size={15}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="transition-transform duration-150 group-hover:translate-x-0.5"
                  />
                </a>
              </div>

              <div className="mt-4 border-t border-line pt-2.5">
                <p className="mb-1.5 font-mono text-xs text-muted">
                  Included in every build package
                </p>
                <ul className="grid grid-cols-1 gap-x-3 gap-y-1 border-t border-line pt-2 sm:grid-cols-2">
                  {kitContents.map((item) => {
                    const isActive = activeHeroLayer === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onMouseEnter={() => {
                            handleKitHover(true);
                            setHoveredLayer(item.id);
                          }}
                          onMouseLeave={() => {
                            setHoveredLayer(null);
                            handleKitHover(false);
                          }}
                          onFocus={() => {
                            handleKitHover(true);
                            setHoveredLayer(item.id);
                          }}
                          onBlur={() => {
                            setHoveredLayer(null);
                            handleKitHover(false);
                          }}
                          onClick={() => {
                            if (!kitOpen) {
                              setKitPinned(true);
                            }
                            setHoveredLayer(isActive ? null : item.id);
                          }}
                          className={cn(
                            "flex w-full cursor-pointer items-baseline gap-2.5 rounded-md px-2 py-1.5 text-start transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-volt-action",
                            isActive ? "bg-[#FAF9F5]" : "hover:bg-[#FAF9F5]/75",
                          )}
                        >
                          <span
                            className={cn(
                              "shrink-0 font-mono text-[11px] tabular-nums",
                              isActive ? "font-semibold text-volt-text" : "text-muted",
                            )}
                          >
                            {item.index}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={cn(
                                "block text-[0.8125rem] font-medium leading-snug",
                                isActive ? "text-volt-text" : "text-alloy",
                              )}
                            >
                              {item.label}
                            </span>
                            <span className="block text-[11.5px] leading-snug text-muted">
                              {item.detail}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            {/* Right Interactive LevUp Project Kit Tray (One Clean Focused Moment) */}
            <div
              role="region"
              aria-label="Inside every project kit"
              onMouseEnter={() => handleKitHover(true)}
              onMouseLeave={() => handleKitHover(false)}
              className="min-w-0 rounded-2xl border border-alloy/10 bg-[#FAF9F5] p-3 sm:p-4 lg:col-span-7 lg:p-5"
            >
              <div className="mb-1 flex items-center justify-between gap-2 px-1 text-xs">
                <span className="font-mono text-muted">Project kit anatomy</span>
                <span className="hidden items-center gap-2 font-mono text-muted sm:inline-flex">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-block size-1.5 rounded-full transition-colors",
                      kitOpen ? "bg-volt-action" : "bg-alloy/30",
                    )}
                  />
                  <span>{kitOpen ? "Four layers unpacked" : "Hover to unpack"}</span>
                </span>
                <span className="font-mono text-muted sm:hidden">
                  {kitOpen ? "Tap a layer" : "Tap box to unpack"}
                </span>
              </div>

              <HeroExplodedKitArtwork
                isOpen={kitOpen}
                activeLayer={activeHeroLayer}
                onTogglePin={() => {
                  if (kitOpen) {
                    setKitPinned(false);
                    setKitHovered(false);
                    setHoveredLayer(null);
                    setSequenceLayer(null);
                  } else {
                    setKitPinned(true);
                  }
                }}
                onSelectLayer={setHoveredLayer}
                onSequenceLayer={setSequenceLayer}
              />
            </div>
          </div>
        </div>
      </RevealSection>

      {/* ─── Band 2: What LevUp Actually Provides (Clean Editorial Ledger) ─── */}
      <RevealSection
        ariaLabelledBy="about-provides-heading"
        className="border-b border-line bg-mineral py-9 sm:py-11"
      >
        <div className={containerClass}>
          <div className="grid min-w-0 items-start gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="about-reveal-item lg:col-span-3">
              <h2
                id="about-provides-heading"
                className="font-display text-xl font-semibold leading-snug tracking-[-0.015em] text-alloy"
              >
                What LevUp
                <br className="hidden lg:inline" /> actually provides
              </h2>
              <span aria-hidden="true" className="mt-3 block h-0.5 w-8 bg-volt-action" />
            </div>

            <ul className="grid min-w-0 grid-cols-1 divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0 lg:col-span-9">
              {capabilities.map(({ title, description, icon: Icon }, index) => (
                <li
                  key={title}
                  style={{ ["--reveal-delay" as string]: `${index * 60}ms` }}
                  className="about-reveal-item min-w-0 py-4 first:pt-0 last:pb-0 md:px-6 md:py-1 md:first:ps-0 md:last:pe-0"
                >
                  <div className="flex items-start gap-3.5">
                    <Icon />
                    <div className="min-w-0">
                      <h3 className="font-display text-[0.9375rem] font-semibold text-alloy">
                        {title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-[0.8125rem]">
                        {description}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </RevealSection>

      {/* ─── Band 3: Dark Alloy Purpose Band (01 / OUR PURPOSE) ─── */}
      <RevealSection
        ariaLabelledBy="about-purpose-heading"
        className="about-alloy-blueprint relative border-b border-alloy-line py-11 text-white sm:py-14"
      >
        <span
          aria-hidden="true"
          className="about-hatch-bars pointer-events-none absolute end-4 top-3 hidden h-3 w-12 text-white/20 sm:block"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute end-0 bottom-0 size-5 bg-volt [clip-path:polygon(100%_0,100%_100%,0_100%)]"
        />

        <div className={containerClass}>
          <div className="grid min-w-0 items-center gap-8 lg:grid-cols-12 lg:gap-8">
            <div className="about-reveal-item lg:col-span-2 lg:self-start lg:pt-1">
              <p className="font-mono text-xs leading-relaxed text-muted-on-alloy">
                01 · Our purpose
              </p>
            </div>

            <div
              style={{ ["--reveal-delay" as string]: "70ms" }}
              className="about-reveal-item min-w-0 lg:col-span-5"
            >
              <h2
                id="about-purpose-heading"
                className="font-display text-[clamp(1.625rem,2.6vw,2.25rem)] leading-[1.14] font-semibold tracking-[-0.02em] text-white"
              >
                Make engineering projects more accessible, practical and build-ready.
              </h2>
              <p className="mt-4 max-w-[48ch] text-sm leading-relaxed text-[#c2d4cf] sm:text-[0.9375rem]">
                We bridge the gap between project ideas and working implementations by providing
                reliable builds, clear documentation and custom development support for academic,
                prototyping and real-world applications.
              </p>
              <p className="mt-4 flex min-h-5 items-center gap-2 font-mono text-xs text-muted-on-alloy">
                <span aria-hidden="true" className="inline-block size-1.5 rounded-full bg-volt" />
                <span>
                  {purposeLayer
                    ? purposeLayerDetails[purposeLayer]
                    : "Exploded enclosure assembly — hover layer to inspect"}
                </span>
              </p>
            </div>

            <div
              style={{ ["--reveal-delay" as string]: "140ms" }}
              className="about-reveal-item min-w-0 lg:col-span-5"
            >
              <PurposeEnclosureArtwork activeLayer={purposeLayer} onSelectLayer={setPurposeLayer} />
            </div>
          </div>
        </div>
      </RevealSection>

      {/* ─── Band 4: From Requirement to Working Project (Custom Build Pipeline) ─── */}
      <RevealSection
        ariaLabelledBy="about-workflow-heading"
        className="border-b border-line bg-mineral py-12 sm:py-16"
      >
        <div ref={workflowRef} className={containerClass}>
          <div className="about-reveal-item flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-3">
              <h2
                id="about-workflow-heading"
                className="font-display text-2xl font-semibold tracking-[-0.02em] text-alloy sm:text-[1.75rem]"
              >
                From requirement to working project
              </h2>
              <span aria-hidden="true" className="hidden h-[1.5px] w-8 bg-volt-action sm:block" />
            </div>
            <p className="text-xs text-muted sm:text-sm">
              A clear, practical flow — from your need to a working, documented build.
            </p>
          </div>

          {/* Open Architectural 4-Column Steps with Active Processing Beam */}
          <ol className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
            {workflowSteps.map((item, index) => {
              const isActive = activeStep === index;
              const isPassed = index < activeStep;
              const Artwork = item.artwork;
              return (
                <li
                  key={item.step}
                  style={{ ["--reveal-delay" as string]: `${index * 60}ms` }}
                  className="about-reveal-item min-w-0"
                >
                  <button
                    type="button"
                    data-active={isActive ? "true" : "false"}
                    onClick={() => {
                      setActiveStep(index);
                      setPlaying(false);
                    }}
                    className="about-step-card group flex w-full cursor-pointer flex-col text-start focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-volt-action"
                  >
                    {/* Precision Stage Top Calibration Beam (Shine sweeps ONLY on active stage) */}
                    <div
                      className={cn(
                        "about-step-beam mb-4 h-[2px] w-full transition-colors duration-300",
                        isActive ? "bg-volt-action" : isPassed ? "bg-alloy/45" : "bg-line",
                      )}
                    />

                    <div className="flex w-full items-start gap-3.5">
                      <Artwork active={isActive} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "font-mono text-xs font-semibold tabular-nums transition-colors",
                              isActive ? "text-volt-text" : "text-muted",
                            )}
                          >
                            {item.step}
                          </span>
                          <span
                            className={cn(
                              "font-mono text-[11px] transition-opacity",
                              isActive
                                ? "text-volt-text opacity-100"
                                : "text-muted opacity-0 group-hover:opacity-100",
                            )}
                          >
                            {item.telemetryCode}
                          </span>
                        </div>
                        <h3
                          className={cn(
                            "mt-0.5 font-display text-[0.9375rem] font-semibold leading-snug transition-colors",
                            isActive ? "text-alloy" : "text-alloy-soft group-hover:text-alloy",
                          )}
                        >
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-muted">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Custom Vernier Timing Bus & Telemetry Signal Track */}
          <div className="about-reveal-item mt-8 rounded-xl border border-line bg-white px-4 py-3.5 sm:px-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-8">
              <div className="flex shrink-0 items-center gap-3 lg:w-72">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? "Pause workflow progression" : "Play workflow progression"}
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-line bg-mineral text-alloy transition-colors hover:border-alloy/40 hover:bg-mineral-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
                >
                  {playing ? (
                    <Pause size={14} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Play size={14} strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold text-alloy tabular-nums">
                    Stage {activeStepMeta.step} / 04 · {activeStepMeta.shortLabel}
                  </p>
                  <p className="truncate text-xs text-muted">{activeStepMeta.statusText}</p>
                </div>
              </div>

              {/* Continuous Sliding Signal Bus + Vernier Calibration Ticks */}
              <div className="relative flex-1 pt-1 pb-2">
                {/* Base Rail */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[12.5%] top-[15px] h-[2px] bg-line"
                />
                {/* Copper Active Progress Beam */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[12.5%] top-[15px] h-[2px] overflow-hidden"
                >
                  <div
                    className="about-bus-packet h-full w-full origin-left bg-volt-action transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ transform: `scaleX(${progressRatio})` }}
                  />
                </div>

                {/* Fine Vernier Calibration Ruler */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[12.5%] top-[21px] flex justify-between"
                >
                  {Array.from({ length: vernierTickCount }, (_, tickIdx) => {
                    const tickFraction = tickIdx / (vernierTickCount - 1);
                    const lit = tickFraction <= progressRatio + 0.001;
                    return (
                      <span
                        key={tickIdx}
                        className={cn(
                          "w-px transition-colors duration-300",
                          tickIdx % 8 === 0 ? "h-2" : "h-1",
                          lit ? "bg-volt-action/70" : "bg-line",
                        )}
                      />
                    );
                  })}
                </div>

                {/* 4 Clickable Milestone Nodes */}
                <div className="relative z-10 grid grid-cols-4 gap-1">
                  {workflowSteps.map((step, index) => {
                    const reached = index <= activeStep;
                    const current = index === activeStep;
                    return (
                      <button
                        key={step.step}
                        type="button"
                        aria-pressed={current}
                        onClick={() => {
                          setActiveStep(index);
                          setPlaying(false);
                        }}
                        className="group flex flex-col items-center gap-3 rounded py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
                      >
                        <span
                          className={cn(
                            "flex size-3.5 items-center justify-center rounded-full border-2 transition-[transform,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                            current
                              ? "scale-125 border-volt-action bg-volt-action ring-4 ring-volt-tint"
                              : reached
                                ? "border-volt-action bg-white"
                                : "border-alloy/35 bg-white group-hover:border-alloy",
                          )}
                        />
                        <span
                          className={cn(
                            "text-xs transition-colors",
                            current
                              ? "font-semibold text-volt-text"
                              : reached
                                ? "font-medium text-alloy"
                                : "text-muted",
                          )}
                        >
                          {step.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* ─── Band 5: Built Around What You Need (3 Pen-and-Ink Discipline Blueprints) ─── */}
      <RevealSection
        ariaLabelledBy="about-disciplines-heading"
        className="border-b border-line bg-mineral py-12 sm:py-16"
      >
        <div className={containerClass}>
          <div className="about-reveal-item flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-3">
              <h2
                id="about-disciplines-heading"
                className="font-display text-2xl font-semibold tracking-[-0.02em] text-alloy sm:text-[1.75rem]"
              >
                Built around what you need
              </h2>
              <span aria-hidden="true" className="hidden h-[1.5px] w-8 bg-volt-action sm:block" />
            </div>
            <p className="text-xs text-muted sm:text-sm">
              Project solutions across hardware, software and integrated systems.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 divide-y divide-line border-y border-line md:grid-cols-3 md:divide-x md:divide-y-0">
            {disciplineColumns.map(
              ({ label, href, action, description, artwork: Artwork }, index) => (
                <a
                  key={label}
                  href={to(href)}
                  style={{ ["--reveal-delay" as string]: `${index * 70}ms` }}
                  className="about-reveal-item group flex min-w-0 flex-col justify-between px-1 py-6 transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-volt-action md:px-6 md:py-7 md:first:ps-1 md:last:pe-1"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="h-4 w-0.5 bg-volt-action transition-transform duration-200 group-hover:scale-y-125"
                      />
                      <span className="font-mono text-xs font-medium text-alloy">{label}</span>
                    </div>

                    <div className="mt-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5">
                      <Artwork />
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-alloy-soft">{description}</p>
                  </div>

                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-volt-text underline-offset-4 group-hover:underline">
                    <span>{action}</span>
                    <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                </a>
              ),
            )}
          </div>
        </div>
      </RevealSection>

      {/* ─── Band 6: Workbench Photo + What You Can Expect ─── */}
      <RevealSection ariaLabelledBy="about-expect-heading" className="bg-mineral py-12 sm:py-16">
        <div className={containerClass}>
          <div className="grid min-w-0 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="about-reveal-item min-w-0 lg:col-span-5">
              <figure className="overflow-hidden rounded-xl border border-line bg-white shadow-card">
                <img
                  src={to("/workbench/about-project-kit.jpg")}
                  width={1408}
                  height={768}
                  decoding="async"
                  alt="LevUp Projects hardware kit box beside an ESP32 board, ultrasonic sensor, jumper wires, blue micro servo, and printed Project Guide manual on a sunlit wooden workbench"
                  className="block aspect-[16/10] w-full object-cover"
                />
              </figure>
            </div>

            <div
              style={{ ["--reveal-delay" as string]: "80ms" }}
              className="about-reveal-item min-w-0 lg:col-span-7"
            >
              <div className="flex items-center gap-3">
                <h2
                  id="about-expect-heading"
                  className="font-display text-2xl font-semibold tracking-[-0.02em] text-alloy sm:text-[1.75rem]"
                >
                  What you can expect
                </h2>
                <span aria-hidden="true" className="h-[1.5px] w-8 bg-volt-action" />
              </div>

              <dl className="mt-5 divide-y divide-line border-y border-line">
                {expectations.map(({ title, description }) => (
                  <div
                    key={title}
                    className="grid min-w-0 gap-2 py-3.5 sm:grid-cols-[minmax(0,0.44fr)_minmax(0,0.56fr)] sm:items-center sm:gap-4"
                  >
                    <dt className="flex items-center gap-2.5 text-sm font-semibold text-alloy">
                      <CheckSquare
                        size={16}
                        strokeWidth={1.6}
                        aria-hidden="true"
                        className="shrink-0 text-volt-text"
                      />
                      <span>{title}</span>
                    </dt>
                    <dd className="text-xs leading-relaxed text-muted sm:border-s sm:border-line sm:ps-4 sm:text-[0.8125rem]">
                      {description}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </RevealSection>

      {/* ─── Band 7: Dark Alloy Bottom CTA Band ("Have a specific project in mind?") ─── */}
      <RevealSection
        ariaLabelledBy="custom-title"
        className="about-alloy-blueprint relative border-t border-alloy-line py-9 text-white sm:py-11"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 140"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
        >
          <path
            d="M460 135 L540 55 L760 55 L825 10"
            stroke="#B95B21"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M460 135 L540 55 L760 55 L825 10"
            stroke="#E56B3F"
            strokeWidth="2"
            fill="none"
            className="about-cta-pulse"
          />
          <circle cx="540" cy="55" r="3.5" fill="#E56B3F" />
          <circle cx="760" cy="55" r="3" fill="#E56B3F" />
        </svg>

        <span
          aria-hidden="true"
          className="about-hatch-bars pointer-events-none absolute end-4 top-3 hidden h-3 w-12 text-white/25 sm:block"
        />

        <div className={containerClass + " relative z-10"}>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <h2
                id="custom-title"
                className="font-display text-[clamp(1.5rem,2.5vw,2rem)] leading-tight font-semibold tracking-[-0.02em] text-white"
              >
                Have a specific project in mind?
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#c2d4cf]">
                Tell us your requirement and we’ll help you scope, develop and deliver a working
                solution.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <a
                href={to("/custom-project")}
                className="about-shine-btn about-shine-auto inline-flex min-h-11 items-center gap-2 rounded-lg bg-volt-action px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-volt-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Discuss your project</span>
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </a>
              <a
                href={to("/projects")}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-alloy-line bg-alloy-soft/35 px-4 text-sm font-semibold text-white transition-colors duration-150 hover:border-white/40 hover:bg-alloy-soft/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>Explore catalog</span>
                <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </RevealSection>
    </article>
  );
}
