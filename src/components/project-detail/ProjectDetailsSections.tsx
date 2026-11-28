import {
  ArrowRight,
  Ban,
  Check,
  ChevronDown,
  Clock,
  Cog,
  Cpu,
  Download,
  Droplets,
  Lock,
  MonitorCheck,
  Sprout,
  Wifi,
  Wrench,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  downloadProjectDeliverable,
  type DeliveryMethodCode,
  type EntitledDeliverableFile,
  type ProjectDetailRecord,
  type ProjectPackageDetail,
} from "@/catalog/project-detail-repository";
import { DesktopPurchaseDock } from "@/components/project-detail/DesktopPurchaseDock";
import { SectionStickyNav, type SectionTab } from "@/components/project-detail/SectionStickyNav";
import { cn } from "@/lib/cn";
import { formatExactPrice } from "@/lib/format";
import { unsplash } from "@/lib/image";
import { to } from "@/lib/routes";

type ProjectDetailsSectionsProps = {
  project: ProjectDetailRecord;
  selectedPackageId: string;
  selectedEditionName?: string;
  selectedDeliveryMethod: DeliveryMethodCode;
  onSelectPackage: (packageId: string) => void;
  onSelectDeliveryMethod: (method: DeliveryMethodCode) => void;
  entitledFiles: EntitledDeliverableFile[];
  isHeroPassed: boolean;
  isAdding: boolean;
  isAlreadyInCart: boolean;
  addFeedback: boolean;
  onAddToCart: () => void;
  onScrollToHero: () => void;
};

const SCROLL_OFFSET_CLASS =
  "scroll-mt-[calc(var(--detail-header-height,4.5rem)+var(--detail-nav-height,3rem)+1rem)]";

function CapabilityIcon({ icon }: { icon: "droplets" | "cog" | "wifi" | "sprout" }) {
  const props = { "aria-hidden": true as const, className: "h-4 w-4 text-volt", strokeWidth: 1.5 };
  if (icon === "droplets") return <Droplets {...props} />;
  if (icon === "wifi") return <Wifi {...props} />;
  if (icon === "sprout") return <Sprout {...props} />;
  return <Cog {...props} />;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function comparisonCellValue(pkg: ProjectPackageDetail, featureKey: string): boolean | string {
  if (Object.prototype.hasOwnProperty.call(pkg.featureMatrix, featureKey)) {
    return pkg.featureMatrix[featureKey];
  }
  return false;
}

/**
 * One-shot scroll reveal wrapper that settles permanently on first entry so
 * interactive controls inside details blocks never shift under pointer focus.
 */
function RevealSection({
  id,
  ariaLabelledBy,
  className,
  children,
}: {
  id?: string;
  ariaLabelledBy?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(
    () =>
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined" ||
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches),
  );

  useEffect(() => {
    const el = sectionRef.current;
    if (revealed || !el) return;

    const revealIfInRange = () => {
      const rect = el.getBoundingClientRect();
      if (rect.height === 0 && rect.bottom === 0) return false;
      if (rect.top <= window.innerHeight + 60) {
        setRevealed(true);
        return true;
      }
      return false;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px 60px 0px" },
    );

    observer.observe(el);
    const frame = window.requestAnimationFrame(revealIfInRange);
    window.addEventListener("scroll", revealIfInRange, { passive: true });
    window.addEventListener("hashchange", revealIfInRange);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", revealIfInRange);
      window.removeEventListener("hashchange", revealIfInRange);
    };
  }, [revealed]);

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-labelledby={ariaLabelledBy}
      className={cn(
        "transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        revealed ? "translate-y-0 opacity-100" : "translate-y-2 opacity-[0.88]",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function ProjectDetailsSections({
  project,
  selectedPackageId,
  selectedEditionName,
  selectedDeliveryMethod,
  onSelectPackage,
  onSelectDeliveryMethod,
  entitledFiles,
  isHeroPassed,
  isAdding,
  isAlreadyInCart,
  addFeedback,
  onAddToCart,
  onScrollToHero,
}: ProjectDetailsSectionsProps) {
  const [openFaqIds, setOpenFaqIds] = useState<Set<string>>(() => new Set());
  const [showAllSpecs, setShowAllSpecs] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const visibleTabs: SectionTab[] = [
    { id: "overview", label: "Overview" },
    ...(project.technicalSpecs.length > 0
      ? [{ id: "specifications", label: "Specifications" }]
      : []),
    ...(project.comparisonFeatures.length > 0 && project.packages.length > 0
      ? [{ id: "compare-editions", label: "Compare editions" }]
      : []),
    { id: "requirements", label: "Deliverables & requirements" },
    ...(project.faqs.length > 0 ? [{ id: "faq", label: "FAQ" }] : []),
  ];

  function toggleFaq(id: string) {
    setOpenFaqIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSecureDownload(fileId: string) {
    setDownloadError(null);
    setDownloadingId(fileId);
    try {
      await downloadProjectDeliverable(fileId);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Could not authorize file download.");
    } finally {
      setDownloadingId(null);
    }
  }

  const customizeHref = to(
    `/custom-project?project=${encodeURIComponent(project.slug)}&type=change-quote`,
  );

  const selectedPackage =
    project.packages.find((pkg) => pkg.id === selectedPackageId) ?? project.packages[0];

  const displayedSpecs =
    showAllSpecs || project.technicalSpecs.length <= 5
      ? project.technicalSpecs
      : project.technicalSpecs.slice(0, 5);

  const requirementGroups = [
    { title: "Requirements", icon: Wrench, items: project.requirements },
    { title: "Compatibility", icon: MonitorCheck, items: project.compatibility },
    { title: "Exclusions", icon: Ban, items: project.exclusions },
  ].filter((group) => group.items.length > 0);

  return (
    <div>
      <SectionStickyNav tabs={visibleTabs} />

      <div className="grid grid-cols-1 items-start gap-8 pt-6 pb-8 lg:grid-cols-12">
        {/* Left Sticky Rail inside Details Band: Summary initially -> Animated Purchase Dock once Hero scrolls past */}
        <div className="hidden lg:sticky lg:top-[calc(var(--detail-header-height,4.5rem)+var(--detail-nav-height,3rem)+1.25rem)] lg:col-span-4 lg:block">
          <DesktopPurchaseDock
            project={project}
            selectedPackage={selectedPackage}
            selectedDeliveryMethod={selectedDeliveryMethod}
            onSelectPackage={onSelectPackage}
            onSelectDeliveryMethod={onSelectDeliveryMethod}
            isHeroPassed={isHeroPassed}
            isAdding={isAdding}
            isAlreadyInCart={isAlreadyInCart}
            addFeedback={addFeedback}
            onAddToCart={onAddToCart}
            onScrollToHero={onScrollToHero}
          />
        </div>

        {/* Right Flowing Information Cards */}
        <div className="min-w-0 space-y-8 lg:col-span-8">
          {/* Section: Concise Project Overview + Key Capabilities */}
          <RevealSection
            id="overview"
            ariaLabelledBy="overview-heading"
            className={cn(SCROLL_OFFSET_CLASS, "space-y-5")}
          >
            <div className="min-w-0">
              <h2
                id="overview-heading"
                className="font-display text-xl font-semibold tracking-[-0.015em] text-alloy"
              >
                Project overview
              </h2>
              <div className="mt-3 max-w-[65ch] space-y-3 font-sans text-sm leading-6 text-muted">
                {(project.overviewParagraphs.length > 0
                  ? project.overviewParagraphs.slice(0, 2)
                  : [project.summary]
                ).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>

            {project.capabilities.length > 0 && (
              <div
                id="capabilities"
                className={cn(
                  SCROLL_OFFSET_CLASS,
                  "rounded-xl bg-alloy p-5 text-white shadow-card sm:p-6",
                )}
              >
                <h3 className="font-display text-base font-medium text-white">
                  What this project does
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {project.capabilities.map((cap) => (
                    <div key={cap.title} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5">
                        <CapabilityIcon icon={cap.icon} />
                      </span>
                      <div className="min-w-0">
                        <h4 className="font-display text-sm font-medium text-white">{cap.title}</h4>
                        <p className="mt-0.5 font-sans text-xs leading-relaxed text-muted-on-alloy">
                          {cap.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </RevealSection>

          {/* Section: Essential Technical Specifications */}
          {project.technicalSpecs.length > 0 && (
            <RevealSection
              id="specifications"
              ariaLabelledBy="specs-heading"
              className={cn(SCROLL_OFFSET_CLASS, "min-w-0")}
            >
              <h2
                id="specs-heading"
                className="font-display text-xl font-semibold tracking-[-0.015em] text-alloy"
              >
                Technical specifications
              </h2>
              <div className="mt-3 overflow-hidden rounded-xl border border-line bg-white shadow-xs">
                <table className="w-full border-collapse text-left font-sans text-xs sm:text-sm">
                  <tbody className="divide-y divide-line">
                    {displayedSpecs.map((spec) => (
                      <tr
                        key={spec.label}
                        className="align-top transition-colors duration-150 hover:bg-mineral/35 motion-reduce:transition-none"
                      >
                        <th
                          scope="row"
                          className="w-[38%] px-4 py-3 font-medium text-muted sm:w-[32%]"
                        >
                          {spec.label}
                        </th>
                        <td className="px-4 py-3 font-medium text-alloy">{spec.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {project.technicalSpecs.length > 5 && (
                  <div className="border-t border-line bg-mineral/35 px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => setShowAllSpecs((current) => !current)}
                      aria-expanded={showAllSpecs}
                      className="font-display text-xs font-medium text-volt-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
                    >
                      {showAllSpecs
                        ? "Show fewer specifications"
                        : `Show all ${project.technicalSpecs.length} specifications`}
                    </button>
                  </div>
                )}
              </div>
            </RevealSection>
          )}

          {/* Section: Compare Editions */}
          {project.comparisonFeatures.length > 0 && project.packages.length > 0 && (
            <RevealSection id="compare-editions" className={cn(SCROLL_OFFSET_CLASS, "min-w-0")}>
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-alloy">
                Compare editions
              </h2>
              <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-white shadow-xs">
                <table className="w-full min-w-[20rem] border-collapse text-left font-sans text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-line bg-mineral/50">
                      <th scope="col" className="px-4 py-3 font-display font-medium text-alloy">
                        Deliverable / Feature
                      </th>
                      {project.packages.map((pkg) => {
                        const active = pkg.id === selectedPackage?.id;
                        return (
                          <th
                            key={pkg.id}
                            scope="col"
                            className={cn(
                              "px-3 py-3 text-center font-display font-medium transition-colors duration-180 motion-reduce:transition-none",
                              active
                                ? "border-t-2 border-t-volt bg-volt-tint/65 text-alloy"
                                : "text-alloy",
                            )}
                          >
                            <span>{pkg.name}</span>
                            {!pkg.isAvailable && (
                              <span className="mt-0.5 block font-sans text-[0.625rem] font-normal text-muted">
                                Unavailable
                              </span>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {project.comparisonFeatures.map((feature) => (
                      <tr key={feature.featureKey}>
                        <th scope="row" className="px-4 py-3 font-medium text-alloy">
                          {feature.label}
                        </th>
                        {project.packages.map((pkg) => {
                          const active = pkg.id === selectedPackage?.id;
                          const value = comparisonCellValue(pkg, feature.featureKey);
                          return (
                            <td
                              key={`${pkg.id}-${feature.featureKey}`}
                              className={cn(
                                "px-3 py-3 text-center transition-colors duration-180 motion-reduce:transition-none",
                                active && "bg-volt-tint/45",
                              )}
                            >
                              {value === true ? (
                                <span className="inline-flex justify-center">
                                  <Check
                                    aria-label="Included"
                                    className="h-4 w-4 text-success"
                                    strokeWidth={1.75}
                                  />
                                </span>
                              ) : value === false ? (
                                <span aria-label="Not included" className="text-muted">
                                  —
                                </span>
                              ) : (
                                <span className="font-medium text-alloy">{value}</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {project.packages.some((pkg) => pkg.footnote) && (
                <p className="mt-2 font-sans text-xs text-muted">
                  {project.packages.find((pkg) => pkg.footnote)?.footnote}
                </p>
              )}
            </RevealSection>
          )}

          {/* Section: Consolidated Deliverables, Protected Access & System Requirements */}
          <RevealSection
            id="requirements"
            ariaLabelledBy="deliverables-req-heading"
            className={SCROLL_OFFSET_CLASS}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="deliverables-req-heading"
                className="font-display text-xl font-semibold tracking-[-0.015em] text-alloy"
              >
                Deliverables &amp; requirements
              </h2>
              {selectedPackage?.deliveryEstimate && (
                <p className="inline-flex items-center gap-1.5 font-sans text-xs text-muted">
                  <Clock
                    aria-hidden="true"
                    className="h-3.5 w-3.5 text-volt-text"
                    strokeWidth={1.5}
                  />
                  <span>
                    {selectedPackage.name} delivery:{" "}
                    <strong className="font-medium text-alloy">
                      {selectedPackage.deliveryEstimate}
                    </strong>
                  </span>
                </p>
              )}
            </div>

            <div className="mt-3 space-y-4">
              {/* Protected Access Notice + Entitled Purchaser Files */}
              <div className="rounded-xl border border-line bg-white p-5 shadow-xs">
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-mineral text-volt-text">
                    <Lock aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-medium leading-snug text-alloy">
                      {project.securityNotice}
                    </p>
                    {selectedEditionName && (
                      <p className="mt-1 font-sans text-xs text-muted">
                        Active selection: {selectedEditionName} Edition ·{" "}
                        {selectedPackage?.deliveryEstimate}
                      </p>
                    )}
                  </div>
                </div>

                {entitledFiles.length > 0 && (
                  <div className="mt-4 space-y-2 border-t border-line pt-4">
                    <p className="font-display text-xs font-medium text-alloy">
                      Your unlocked project files
                    </p>
                    {downloadError && (
                      <p role="alert" className="font-sans text-xs font-medium text-volt-text">
                        {downloadError}
                      </p>
                    )}
                    <ul className="space-y-2">
                      {entitledFiles.map((file) => (
                        <li
                          key={file.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-mineral/40 px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-sans text-xs font-medium text-alloy">
                              {file.fileLabel}
                            </p>
                            <p className="font-mono text-xs text-muted tabular-nums">
                              {file.editionName} · {formatBytes(file.fileSizeBytes)}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={downloadingId === file.id}
                            onClick={() => handleSecureDownload(file.id)}
                            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md bg-alloy px-3 py-1.5 font-display text-xs font-medium text-white transition-colors duration-150 hover:bg-alloy-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action disabled:opacity-50"
                          >
                            <Download
                              aria-hidden="true"
                              className="h-3.5 w-3.5"
                              strokeWidth={1.5}
                            />
                            {downloadingId === file.id ? "Preparing…" : "Download"}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Requirements, Compatibility & Exclusions in one clean unified hairline container */}
              {requirementGroups.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-line bg-white shadow-xs">
                  <div className="divide-y divide-line">
                    {requirementGroups.map(({ title, icon: Icon, items }) => (
                      <div key={title} className="p-4 sm:px-5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center text-alloy-soft">
                            <Icon aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                          </span>
                          <h3 className="font-display text-sm font-medium text-alloy">{title}</h3>
                        </div>
                        <ul className="mt-2 list-disc space-y-1 pl-6 font-sans text-xs leading-relaxed text-muted sm:text-sm">
                          {items.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </RevealSection>

          {/* Section: FAQs + Concise Inline Customization Prompt */}
          {project.faqs.length > 0 && (
            <RevealSection
              id="faq"
              ariaLabelledBy="faq-heading"
              className={cn(SCROLL_OFFSET_CLASS, "space-y-3")}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  id="faq-heading"
                  className="font-display text-xl font-semibold tracking-[-0.015em] text-alloy"
                >
                  Frequently asked questions
                </h2>
                <a
                  href={customizeHref}
                  className="inline-flex items-center gap-1 font-sans text-xs font-medium text-volt-text hover:underline"
                >
                  Need project modifications? Request customization{" "}
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
              </div>

              <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white shadow-xs">
                {project.faqs.map((faq) => {
                  const isOpen = openFaqIds.has(faq.id);
                  const buttonId = `faq-btn-${faq.id}`;
                  const panelId = `faq-panel-${faq.id}`;
                  return (
                    <div key={faq.id}>
                      <h3>
                        <button
                          id={buttonId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => toggleFaq(faq.id)}
                          className="flex min-h-[44px] w-full items-center justify-between gap-4 px-5 py-3 text-left font-display text-sm font-medium text-alloy transition-colors duration-180 hover:bg-mineral/45 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-volt-action motion-reduce:transition-none"
                        >
                          <span>{faq.question}</span>
                          <ChevronDown
                            aria-hidden="true"
                            strokeWidth={1.5}
                            className={cn(
                              "h-4 w-4 shrink-0 text-muted transition-transform duration-200 motion-reduce:transition-none",
                              isOpen && "rotate-180",
                            )}
                          />
                        </button>
                      </h3>
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        aria-hidden={!isOpen}
                        className={cn(
                          "grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none",
                          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                        )}
                      >
                        <div className="overflow-hidden">
                          <div className="border-t border-line/60 bg-mineral/25 px-5 py-3 font-sans text-xs leading-relaxed text-muted sm:text-sm">
                            {faq.answer}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </RevealSection>
          )}
        </div>
      </div>
    </div>
  );
}

export function RelatedProjectsSection({ project }: { project: ProjectDetailRecord }) {
  if (project.relatedProjects.length === 0) return null;

  return (
    <RevealSection
      ariaLabelledBy="related-projects-heading"
      className="border-t border-line pt-8 pb-6"
    >
      <div className="flex items-center justify-between gap-4">
        <h2
          id="related-projects-heading"
          className="font-display text-xl font-semibold tracking-[-0.015em] text-alloy"
        >
          Related projects
        </h2>
        <a
          href={to(`/projects?category=${encodeURIComponent(project.categorySlug)}`)}
          className="inline-flex items-center gap-1 font-display text-xs font-medium text-volt-text hover:underline sm:text-sm"
        >
          View category <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
        </a>
      </div>

      <ul className="mt-4 grid grid-cols-1 items-stretch gap-4 md:grid-cols-3">
        {project.relatedProjects.map((rel) => {
          const thumbSrc = rel.imageUrl ?? (rel.imageId ? unsplash(rel.imageId, 320) : undefined);
          return (
            <li key={rel.id} className="h-full">
              <a
                href={to(`/projects/${encodeURIComponent(rel.slug)}`)}
                className="group flex h-full items-stretch gap-3 rounded-xl border border-line bg-white p-4 shadow-xs transition-[border-color,box-shadow] duration-180 hover:border-alloy/45 hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-reduce:transition-none"
              >
                <div className="aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-lg bg-mineral sm:w-28">
                  {thumbSrc ? (
                    <img
                      src={thumbSrc}
                      alt=""
                      width={160}
                      height={120}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-alloy text-volt">
                      <Cpu aria-hidden="true" className="h-5 w-5" strokeWidth={1.5} />
                    </div>
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                  <div>
                    <p className="font-mono text-xs text-muted">{rel.categoryLabel}</p>
                    <h3 className="mt-1 line-clamp-2 font-display text-sm font-medium leading-snug text-alloy transition-colors group-hover:text-volt-text">
                      {rel.title}
                    </h3>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="font-sans text-xs font-medium text-alloy tabular-nums">
                      {rel.startingPricePaise !== null
                        ? `From ${formatExactPrice(rel.startingPricePaise)}`
                        : rel.categoryLabel}
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      strokeWidth={1.5}
                      className="h-3.5 w-3.5 shrink-0 text-volt-text transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
                    />
                  </div>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
    </RevealSection>
  );
}
