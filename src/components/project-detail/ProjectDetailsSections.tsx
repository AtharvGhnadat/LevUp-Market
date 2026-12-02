import {
  ArrowLeft,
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
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  downloadProjectDeliverable,
  type EntitledDeliverableFile,
  type ProjectDetailRecord,
  type ProjectPackageDetail,
} from "@/catalog/project-detail-repository";
import { SectionStickyNav, type SectionTab } from "@/components/project-detail/SectionStickyNav";
import { cn } from "@/lib/cn";
import { formatExactPrice } from "@/lib/format";
import { unsplash } from "@/lib/image";
import { to } from "@/lib/routes";

type ProjectDetailsSectionsProps = {
  project: ProjectDetailRecord;
  selectedPackageId: string;
  selectedEditionName?: string;
  totalPaise: number;
  canPurchase: boolean;
  entitledFiles: EntitledDeliverableFile[];
  isHeroPassed: boolean;
  isAdding: boolean;
  isAlreadyInCart: boolean;
  onAddToCart: () => void;
};

const SCROLL_OFFSET_CLASS =
  "scroll-mt-[calc(var(--detail-header-height,4.5rem)+var(--detail-nav-height,3rem)+1.25rem)]";

function CapabilityIcon({ icon }: { icon: "droplets" | "cog" | "wifi" | "sprout" }) {
  const props = { "aria-hidden": true as const, className: "h-4 w-4 text-volt", strokeWidth: 1.6 };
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
 * One-shot scroll reveal wrapper that settles cleanly on entry so
 * interactive elements never shift while being clicked.
 */
function RevealSection({
  id,
  ariaLabelledBy,
  delayMs = 0,
  className,
  children,
}: {
  id?: string;
  ariaLabelledBy?: string;
  delayMs?: number;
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
      style={revealed && delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn(
        "transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        revealed ? "translate-y-0 opacity-100" : "translate-y-2.5 opacity-[0.82]",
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
  totalPaise,
  canPurchase,
  entitledFiles,
  isHeroPassed,
  isAdding,
  isAlreadyInCart,
  onAddToCart,
}: ProjectDetailsSectionsProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [showAllSpecs, setShowAllSpecs] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const hasSpecs = project.technicalSpecs.length > 0;
  const hasComparison = project.comparisonFeatures.length > 0 && project.packages.length > 0;
  const hasFaqs = project.faqs.length > 0;

  const visibleTabs = useMemo<SectionTab[]>(
    () => [
      { id: "overview", label: "Overview" },
      ...(hasSpecs ? [{ id: "specifications", label: "Specifications" }] : []),
      ...(hasComparison ? [{ id: "compare-editions", label: "Compare editions" }] : []),
      { id: "requirements", label: "Deliverables" },
      ...(hasFaqs ? [{ id: "faq", label: "FAQ" }] : []),
    ],
    [hasSpecs, hasComparison, hasFaqs],
  );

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

  const extraCompatibilityGroups = [
    { title: "Compatibility", icon: MonitorCheck, items: project.compatibility },
    { title: "Exclusions", icon: Ban, items: project.exclusions },
  ].filter((group) => group.items.length > 0);

  return (
    <div>
      <SectionStickyNav
        tabs={visibleTabs}
        quickAction={{
          visible: isHeroPassed,
          editionName: selectedEditionName ?? selectedPackage?.name,
          totalPaise,
          canPurchase,
          isAdding,
          isAlreadyInCart,
          onAddToCart,
        }}
      />

      <div className="space-y-10 pt-8 pb-8">
        {/* Band 1: Overview (5 cols) + Dark Alloy Capabilities Panel (7 cols) */}
        <RevealSection
          id="overview"
          ariaLabelledBy="overview-heading"
          className={cn(SCROLL_OFFSET_CLASS, "grid grid-cols-1 items-start gap-6 lg:grid-cols-12")}
        >
          <div className="min-w-0 lg:col-span-5">
            <h2
              id="overview-heading"
              className="font-display text-xl font-semibold tracking-[-0.015em] text-alloy"
            >
              Project overview
            </h2>
            <div className="mt-3 max-w-[60ch] space-y-3 font-sans text-sm leading-6 text-muted">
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
                "alloy-card-luminous rounded-2xl border border-alloy-line/50 p-6 text-white sm:p-7 lg:col-span-7",
              )}
            >
              <h3 className="font-display text-base font-semibold tracking-tight text-white">
                What this project does
              </h3>
              <div
                className={cn(
                  "mt-5 grid grid-cols-1 gap-5",
                  project.capabilities.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
                )}
              >
                {project.capabilities.map((cap) => (
                  <div key={cap.title} className="group space-y-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 transition-[background-color,border-color,transform] duration-180 group-hover:border-volt/50 group-hover:bg-white/15 motion-reduce:transition-none">
                      <CapabilityIcon icon={cap.icon} />
                    </span>
                    <div>
                      <h4 className="font-display text-sm font-semibold text-white">{cap.title}</h4>
                      <p className="mt-1 font-sans text-xs leading-relaxed text-muted-on-alloy">
                        {cap.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </RevealSection>

        {/* Band 2: Technical Specifications (6 cols) & Compare Editions (6 cols) */}
        {(project.technicalSpecs.length > 0 ||
          (project.comparisonFeatures.length > 0 && project.packages.length > 0)) && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {project.technicalSpecs.length > 0 && (
              <RevealSection
                id="specifications"
                ariaLabelledBy="specs-heading"
                className={cn(SCROLL_OFFSET_CLASS, "min-w-0 lg:col-span-6")}
              >
                <h2
                  id="specs-heading"
                  className="font-display text-xl font-semibold tracking-[-0.015em] text-alloy"
                >
                  Technical specifications
                </h2>
                <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
                  <table className="w-full border-collapse text-left font-sans text-xs sm:text-sm">
                    <tbody className="divide-y divide-line">
                      {displayedSpecs.map((spec) => (
                        <tr
                          key={spec.label}
                          className="align-top transition-colors duration-150 hover:bg-mineral/35 motion-reduce:transition-none"
                        >
                          <th
                            scope="row"
                            className="w-[38%] px-3 py-2.5 font-medium text-muted wrap-anywhere sm:w-[36%] sm:px-4 sm:py-3"
                          >
                            {spec.label}
                          </th>
                          <td className="px-3 py-2.5 font-medium text-alloy wrap-anywhere sm:px-4 sm:py-3">
                            {spec.value}
                          </td>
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
                        className="font-display text-xs font-semibold text-volt-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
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

            {project.comparisonFeatures.length > 0 && project.packages.length > 0 && (
              <RevealSection
                id="compare-editions"
                delayMs={75}
                className={cn(
                  SCROLL_OFFSET_CLASS,
                  "min-w-0",
                  project.technicalSpecs.length > 0 ? "lg:col-span-6" : "lg:col-span-12",
                )}
              >
                <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-alloy">
                  Compare editions
                </h2>
                <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-white shadow-xs">
                  <table className="w-full border-collapse text-left font-sans text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-line bg-mineral/50">
                        <th
                          scope="col"
                          className="px-3 py-2.5 font-display font-medium text-alloy sm:px-4 sm:py-3"
                        >
                          Deliverable / Feature
                        </th>
                        {project.packages.map((pkg) => {
                          const active = pkg.id === selectedPackage?.id;
                          return (
                            <th
                              key={pkg.id}
                              scope="col"
                              className={cn(
                                "px-2 py-2.5 text-center font-display font-semibold transition-colors duration-180 sm:px-3 sm:py-3 motion-reduce:transition-none",
                                active
                                  ? "border-t-2 border-t-volt-action bg-volt-tint/65 text-alloy"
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
                          <th
                            scope="row"
                            className="px-3 py-2.5 font-medium text-alloy wrap-anywhere sm:px-4 sm:py-3"
                          >
                            {feature.label}
                          </th>
                          {project.packages.map((pkg) => {
                            const active = pkg.id === selectedPackage?.id;
                            const value = comparisonCellValue(pkg, feature.featureKey);
                            return (
                              <td
                                key={`${pkg.id}-${feature.featureKey}`}
                                className={cn(
                                  "px-2 py-2.5 text-center transition-colors duration-180 sm:px-3 sm:py-3 motion-reduce:transition-none",
                                  active && "bg-volt-tint/45",
                                )}
                              >
                                {value === true ? (
                                  <span className="inline-flex justify-center">
                                    <Check
                                      aria-label="Included"
                                      className="h-4 w-4 text-success"
                                      strokeWidth={1.85}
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
          </div>
        )}

        {/* Band 3: Deliverables & Requirements (6 cols) paired with FAQs (6 cols) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <RevealSection
            id="requirements"
            ariaLabelledBy="deliverables-req-heading"
            className={cn(
              SCROLL_OFFSET_CLASS,
              "min-w-0",
              project.faqs.length > 0 ? "lg:col-span-6" : "lg:col-span-12",
            )}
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
                  <span>{selectedPackage.deliveryEstimate}</span>
                </p>
              )}
            </div>

            <div className="mt-3 space-y-5 rounded-2xl border border-line bg-white p-5 shadow-xs sm:p-6">
              {/* Protected Access Banner + Entitled Downloads */}
              <div className="rounded-xl border border-volt/20 bg-volt-tint/45 px-4 py-3">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-volt/25 bg-white text-volt-text">
                    <Lock aria-hidden="true" className="h-4 w-4" strokeWidth={1.6} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-semibold leading-snug text-alloy">
                      {project.securityNotice}
                    </p>
                    {selectedEditionName && (
                      <p className="mt-0.5 font-sans text-xs text-muted">
                        Selected configuration: {selectedEditionName} Edition
                      </p>
                    )}
                  </div>
                </div>

                {entitledFiles.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-volt/15 pt-3">
                    <p className="font-display text-xs font-semibold text-alloy">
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
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2"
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
                            className="btn-shine inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md bg-alloy px-3 py-1.5 font-display text-xs font-medium text-white transition-colors duration-150 hover:bg-alloy-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action disabled:opacity-50"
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

              {/* Balanced Two-Column Breakdown Inside Unified Card: What you get + Requirements */}
              <div className="grid grid-cols-1 gap-6 border-t border-line pt-5 sm:grid-cols-2">
                {selectedPackage && (
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-semibold text-alloy">
                      What you get ({selectedPackage.name})
                    </h3>
                    <ul className="mt-2.5 space-y-2 font-sans text-xs leading-relaxed text-alloy">
                      {selectedPackage.deliverables.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check
                            aria-hidden="true"
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                            strokeWidth={1.85}
                          />
                          <span className="min-w-0 wrap-anywhere">{item}</span>
                        </li>
                      ))}
                      {selectedPackage.supportDays > 0 && (
                        <li className="flex items-start gap-2 text-muted">
                          <Check
                            aria-hidden="true"
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                            strokeWidth={1.85}
                          />
                          <span>{selectedPackage.supportSummary}</span>
                        </li>
                      )}
                    </ul>
                  </div>
                )}

                {project.requirements.length > 0 && (
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-semibold text-alloy">Requirements</h3>
                    <ul className="mt-2.5 list-disc space-y-2 pl-4 font-sans text-xs leading-relaxed text-muted">
                      {project.requirements.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Progressive Disclosure for Compatibility & Exclusions */}
              {extraCompatibilityGroups.length > 0 && (
                <div className="border-t border-line pt-3">
                  <button
                    type="button"
                    aria-expanded={showNotes}
                    onClick={() => setShowNotes((current) => !current)}
                    className="inline-flex items-center gap-1.5 font-display text-xs font-semibold text-volt-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
                  >
                    <span>
                      {showNotes ? "Hide compatibility & exclusions" : "Compatibility & exclusions"}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-180 motion-reduce:transition-none",
                        showNotes && "rotate-180",
                      )}
                    />
                  </button>
                  {showNotes && (
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {extraCompatibilityGroups.map(({ title, icon: Icon, items }) => (
                        <div key={title}>
                          <div className="flex items-center gap-1.5">
                            <Icon
                              aria-hidden="true"
                              className="h-3.5 w-3.5 text-alloy-soft"
                              strokeWidth={1.6}
                            />
                            <h4 className="font-display text-xs font-semibold text-alloy">
                              {title}
                            </h4>
                          </div>
                          <ul className="mt-1.5 list-disc space-y-1 pl-4 font-sans text-xs leading-relaxed text-muted">
                            {items.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </RevealSection>

          {project.faqs.length > 0 && (
            <RevealSection
              id="faq"
              ariaLabelledBy="faq-heading"
              delayMs={75}
              className={cn(SCROLL_OFFSET_CLASS, "min-w-0 space-y-3 lg:col-span-6")}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  id="faq-heading"
                  className="font-display text-xl font-semibold tracking-[-0.015em] text-alloy"
                >
                  FAQs
                </h2>
                <a
                  href={customizeHref}
                  className="inline-flex items-center gap-1 font-sans text-xs font-medium text-volt-text hover:underline"
                >
                  Need project modifications? Request customization{" "}
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
              </div>

              <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white shadow-xs">
                {project.faqs.map((faq) => {
                  const isOpen = openFaqId === faq.id;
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
                          onClick={() =>
                            setOpenFaqId((current) => (current === faq.id ? null : faq.id))
                          }
                          className="flex min-h-[48px] w-full items-center justify-between gap-4 px-5 py-3 text-left font-display text-sm font-medium text-alloy transition-colors duration-180 hover:bg-mineral/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-volt-action motion-reduce:transition-none"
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
                        inert={!isOpen}
                        className={cn(
                          "grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none",
                          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                        )}
                      >
                        <div className="min-h-0 overflow-hidden">
                          <div className="border-t border-line/60 bg-mineral/25 px-5 py-3.5 font-sans text-xs leading-relaxed text-muted sm:text-sm">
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
  const trackRef = useRef<HTMLUListElement>(null);
  const trackId = useId();
  const [edges, setEdges] = useState({ start: true, end: true });

  function updateEdges(track: HTMLUListElement) {
    const start = track.scrollLeft <= 2;
    const end = track.scrollWidth - track.clientWidth - track.scrollLeft <= 2;
    setEdges((previous) =>
      previous.start === start && previous.end === end ? previous : { start, end },
    );
  }

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => updateEdges(track));
    observer.observe(track);
    return () => observer.disconnect();
  }, [project.relatedProjects.length]);

  function scrollToCard(direction: "previous" | "next" | "first" | "last") {
    const track = trackRef.current;
    if (!track) return;
    const offsets = Array.from(track.children, (card) => (card as HTMLElement).offsetLeft);
    const start = track.scrollLeft;
    const end = track.scrollWidth - track.clientWidth;
    let target = direction === "first" ? 0 : end;
    if (direction === "previous") {
      target = offsets.reverse().find((offset) => offset < start - 2) ?? 0;
    }
    if (direction === "next") {
      target = offsets.find((offset) => offset > start + 2) ?? end;
    }
    track.scrollTo({
      left: Math.min(target, end),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  if (project.relatedProjects.length === 0) return null;

  return (
    <RevealSection
      ariaLabelledBy="related-projects-heading"
      className="border-t border-line pt-8 pb-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="related-projects-heading"
          className="font-display text-xl font-semibold tracking-[-0.015em] text-alloy"
        >
          Related projects
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={to(`/projects?category=${encodeURIComponent(project.categorySlug)}`)}
            className="inline-flex min-h-11 items-center gap-1 font-display text-xs font-semibold text-volt-text hover:underline sm:text-sm"
          >
            View category <ArrowRight aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
          </a>
          {project.relatedProjects.length > 1 && (
            <div role="group" aria-label="Related project controls" className="flex gap-1.5">
              {(
                [
                  { direction: "previous", Icon: ArrowLeft, disabled: edges.start },
                  { direction: "next", Icon: ArrowRight, disabled: edges.end },
                ] as const
              ).map(({ direction, Icon, disabled }) => (
                <button
                  key={direction}
                  type="button"
                  aria-controls={trackId}
                  aria-label={
                    direction === "previous" ? "Previous related project" : "Next related project"
                  }
                  aria-disabled={disabled}
                  onClick={() => {
                    if (!disabled) scrollToCard(direction);
                  }}
                  className="inline-flex size-10 items-center justify-center rounded-lg border border-line bg-white text-alloy shadow-xs motion-safe:transition-colors motion-safe:duration-200 hover:border-alloy/50 hover:bg-mineral aria-disabled:cursor-default aria-disabled:opacity-45 aria-disabled:hover:border-line aria-disabled:hover:bg-white sm:size-11"
                >
                  <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <ul
        ref={trackRef}
        id={trackId}
        aria-label="Related project carousel"
        role="list"
        tabIndex={edges.start && edges.end ? undefined : 0}
        onScroll={(event) => updateEdges(event.currentTarget)}
        onKeyDown={(event) => {
          const direction =
            event.key === "ArrowLeft"
              ? "previous"
              : event.key === "ArrowRight"
                ? "next"
                : event.key === "Home"
                  ? "first"
                  : event.key === "End"
                    ? "last"
                    : null;
          if (!direction || (edges.start && edges.end)) return;
          event.preventDefault();
          scrollToCard(direction);
        }}
        className="relative mt-3.5 grid snap-x snap-mandatory auto-cols-[86%] grid-flow-col items-stretch gap-3.5 overflow-x-auto overscroll-x-contain pb-2 outline-offset-[-2px] sm:auto-cols-[calc((100%-0.875rem)/2)] lg:auto-cols-[calc((100%-1.75rem)/3)]"
      >
        {project.relatedProjects.map((rel) => {
          const thumbSrc = rel.imageUrl ?? (rel.imageId ? unsplash(rel.imageId, 320) : undefined);
          return (
            <li key={rel.id} className="min-w-0 snap-start">
              <a
                href={to(`/projects/${encodeURIComponent(rel.slug)}`)}
                className="gallery-stage-sheen surface-card-interactive group relative flex h-full items-stretch gap-3.5 overflow-hidden rounded-xl border border-line bg-white p-3.5 shadow-xs hover:border-alloy/40 hover:shadow-card focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-volt-action"
              >
                <div className="aspect-[4/3] w-24 shrink-0 self-start overflow-hidden rounded-lg border border-line/60 bg-mineral sm:w-28">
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
                    <p className="font-sans text-xs font-medium text-muted">{rel.categoryLabel}</p>
                    <h3 className="mt-1 font-display text-sm font-semibold leading-snug text-alloy wrap-anywhere motion-safe:transition-colors motion-safe:duration-200 group-hover:text-volt-text">
                      {rel.title}
                    </h3>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="font-sans text-xs font-semibold text-alloy tabular-nums">
                      {rel.startingPricePaise !== null
                        ? `From ${formatExactPrice(rel.startingPricePaise)}`
                        : rel.categoryLabel}
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      strokeWidth={1.6}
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
