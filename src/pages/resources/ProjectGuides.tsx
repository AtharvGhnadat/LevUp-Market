import { useEffect } from "react";
import {
  BookOpen,
  Check,
  X,
  ArrowRight,
  Cpu,
  Layers,
  FileCheck2,
  Clock,
  Radio,
  Bot,
  Zap,
  Globe,
  HelpCircle,
  Headphones,
} from "lucide-react";
import { to } from "@/lib/routes";
import { projectDomains, packageComparison } from "@/data/resources-data";
import { Container } from "@/components/ui/Container";

export function ProjectGuides() {
  useEffect(() => {
    if (window.location.hash) {
      const id = window.location.hash.slice(1);
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, []);

  return (
    <div className="py-8 sm:py-12 lg:py-16">
      <Container size="content">
        {/* Breadcrumb Navigation */}
        <div className="mb-4 flex items-center gap-2 text-xs font-mono text-muted">
          <a href={to("/resources")} className="hover:text-alloy transition-colors">
            Resources
          </a>
          <span>/</span>
          <span className="text-alloy font-semibold">Project Guides</span>
        </div>

        {/* Header */}
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-1 text-xs font-mono font-medium text-muted">
            <BookOpen size={14} className="text-volt-action" strokeWidth={1.75} />
            <span>ENGINEERING PRACTICE &amp; SPECIFICATIONS</span>
          </div>
          <h1 className="mt-4 font-display text-hero font-semibold text-alloy">
            Engineering Project Guides
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-muted">
            A comprehensive reference for choosing project domains, comparing package tiers,
            creating actionable custom engineering briefs, and understanding our delivery
            verification standards.
          </p>
        </div>

        {/* Table of Contents Pill Bar */}
        <nav
          aria-label="Table of contents"
          className="mt-8 flex flex-wrap gap-2 rounded-xl border border-line bg-white p-2 shadow-xs"
        >
          {[
            { id: "domains", label: "1. Engineering Domains" },
            { id: "packages", label: "2. Package Deliverables Matrix" },
            { id: "custom-brief", label: "3. Formulating a Custom Brief" },
            { id: "delivery-revisions", label: "4. Delivery & Revision Policy" },
          ].map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="rounded-lg bg-mineral/60 px-3.5 py-1.5 font-display text-xs font-medium text-alloy transition-colors hover:bg-mineral hover:text-alloy"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Section 1: Choosing the Engineering Domain */}
        <section id="domains" className="mt-14 scroll-mt-24 border-t border-line pt-10">
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-volt-text">
              Section 01
            </span>
            <h2 className="mt-1 font-display text-2xl font-semibold text-alloy">
              Choose the Right Engineering Domain
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Select an architecture that matches your technical timeline, component availability,
              and computational requirements.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projectDomains.map((dom) => (
              <div
                key={dom.id}
                className="flex flex-col justify-between rounded-xl border border-line bg-white p-5 shadow-xs transition-all hover:border-alloy/40 hover:shadow-card"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded bg-mineral px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-muted">
                      {dom.categorySlug}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-base font-semibold text-alloy">
                    {dom.name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-volt-text">{dom.tagline}</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{dom.description}</p>

                  <div className="mt-4 space-y-2 border-t border-line/60 pt-3">
                    <div>
                      <span className="block font-mono text-[10px] uppercase text-muted">
                        Typical Controllers:
                      </span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {dom.controllers.map((c) => (
                          <span
                            key={c}
                            className="rounded bg-mineral/80 px-1.5 py-0.5 font-mono text-[10px] text-alloy"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="block font-mono text-[10px] uppercase text-muted">
                        Protocols &amp; Toolchains:
                      </span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {dom.protocols.map((p) => (
                          <span
                            key={p}
                            className="rounded bg-mineral/80 px-1.5 py-0.5 font-mono text-[10px] text-alloy"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-line/60">
                  <a
                    href={to(`/projects?category=${dom.categorySlug}`)}
                    className="inline-flex items-center gap-1 font-display text-xs font-semibold text-volt-action hover:underline"
                  >
                    <span>Browse {dom.name} projects</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: Package Comparison Matrix */}
        <section id="packages" className="mt-16 scroll-mt-24 border-t border-line pt-10">
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-volt-text">
              Section 02
            </span>
            <h2 className="mt-1 font-display text-2xl font-semibold text-alloy">
              Package Deliverables Comparison Matrix
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Choose the package tier that matches your stage: pure digital design files, tested
              hardware kits, or turnkey assembled prototypes.
            </p>
          </div>

          <div className="mt-8 overflow-x-auto rounded-xl border border-line bg-white shadow-xs">
            <table className="w-full min-w-[640px] text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-mineral/40">
                  <th className="py-4 px-5 font-display text-xs font-semibold uppercase tracking-wider text-muted">
                    Deliverable Item
                  </th>
                  <th className="py-4 px-4 font-display text-xs font-semibold text-center uppercase tracking-wider text-alloy w-36">
                    Source Code Tier
                  </th>
                  <th className="py-4 px-4 font-display text-xs font-semibold text-center uppercase tracking-wider text-alloy w-36 bg-mineral/60">
                    Tested Kit Tier
                  </th>
                  <th className="py-4 px-4 font-display text-xs font-semibold text-center uppercase tracking-wider text-volt-action w-40">
                    Turnkey Prototype
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-sans text-sm">
                {packageComparison.map((row) => (
                  <tr key={row.deliverable} className="hover:bg-mineral/20 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="font-display text-sm font-semibold text-alloy">
                        {row.deliverable}
                      </div>
                      <div className="mt-0.5 text-xs text-muted max-w-md">{row.description}</div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {typeof row.codeTier === "boolean" ? (
                        row.codeTier ? (
                          <span className="inline-flex size-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                            <Check size={15} strokeWidth={2.5} />
                          </span>
                        ) : (
                          <span className="inline-flex size-6 items-center justify-center rounded-full bg-mineral text-muted/60">
                            <X size={14} strokeWidth={2} />
                          </span>
                        )
                      ) : (
                        <span className="font-mono text-xs font-semibold text-alloy">
                          {row.codeTier}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center bg-mineral/20">
                      {typeof row.kitTier === "boolean" ? (
                        row.kitTier ? (
                          <span className="inline-flex size-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                            <Check size={15} strokeWidth={2.5} />
                          </span>
                        ) : (
                          <span className="inline-flex size-6 items-center justify-center rounded-full bg-mineral text-muted/60">
                            <X size={14} strokeWidth={2} />
                          </span>
                        )
                      ) : (
                        <span className="font-mono text-xs font-semibold text-alloy">
                          {row.kitTier}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {typeof row.turnkeyTier === "boolean" ? (
                        row.turnkeyTier ? (
                          <span className="inline-flex size-6 items-center justify-center rounded-full bg-volt-action/10 text-volt-action">
                            <Check size={15} strokeWidth={2.5} />
                          </span>
                        ) : (
                          <span className="inline-flex size-6 items-center justify-center rounded-full bg-mineral text-muted/60">
                            <X size={14} strokeWidth={2} />
                          </span>
                        )
                      ) : (
                        <span className="font-mono text-xs font-semibold text-volt-text">
                          {row.turnkeyTier}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 3: Formulating a Custom Project Brief */}
        <section id="custom-brief" className="mt-16 scroll-mt-24 border-t border-line pt-10">
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-volt-text">
              Section 03
            </span>
            <h2 className="mt-1 font-display text-2xl font-semibold text-alloy">
              Formulate an Effective Custom Project Brief
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Follow this 4-step framework before submitting a custom development request to
              guarantee an accurate engineering quotation within 24 hours.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {[
              {
                num: "01",
                title: "Define Target Problem & Core Logic",
                detail:
                  "State the exact functional objective (e.g., 'Real-time pipeline leakage detection using differential pressure transducers and LoRa telemetry'). Avoid vague scope descriptions.",
              },
              {
                num: "02",
                title: "Specify Hardware & Microcontroller Constraints",
                detail:
                  "Identify power supply constraints (battery capacity, solar harvesting, 12V mains), preferred MCU families (ESP32 vs STM32), and required form-factor dimensions.",
              },
              {
                num: "03",
                title: "Document Communication & Telemetry Interfaces",
                detail:
                  "Clarify peripheral protocols (I2C, SPI, RS-485 Modbus, CAN) and cloud backend connectivity (MQTT over TLS, HTTP REST endpoint, local dashboard display).",
              },
              {
                num: "04",
                title: "Set Milestone Dates & Budget Target",
                detail:
                  "Specify your required delivery deadline (academic submission window or product demo date) and target tier. This enables optimal component selection during quotation review.",
              },
            ].map((step) => (
              <div key={step.num} className="rounded-xl border border-line bg-white p-6 shadow-xs">
                <span className="font-mono text-xs font-bold text-volt-action">
                  STEP {step.num}
                </span>
                <h3 className="mt-2 font-display text-base font-semibold text-alloy">
                  {step.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted">{step.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-line bg-mineral/40 p-5">
            <div>
              <h4 className="font-display text-sm font-semibold text-alloy">
                Ready to submit your custom specifications?
              </h4>
              <p className="text-xs text-muted">
                Our custom brief builder creates an unalterable PDF specification and assigns a
                senior engineer.
              </p>
            </div>
            <a
              href={to("/custom-project")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-alloy px-4 py-2 font-display text-xs font-semibold text-white shadow-xs hover:bg-alloy-soft transition-colors"
            >
              <span>Build Custom Brief</span>
              <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Section 4: Delivery Protocol & 14-Day Revisions */}
        <section id="delivery-revisions" className="mt-16 scroll-mt-24 border-t border-line pt-10">
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-volt-text">
              Section 04
            </span>
            <h2 className="mt-1 font-display text-2xl font-semibold text-alloy">
              Delivery Protocol &amp; 14-Day Revision Window
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Every project deliverable undergoes bench testing before release, backed by our
              dedicated revision window.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-line bg-white p-5 shadow-xs">
              <span className="flex size-8 items-center justify-center rounded-lg bg-mineral text-alloy">
                <FileCheck2 size={18} strokeWidth={1.75} />
              </span>
              <h3 className="mt-3 font-display text-sm font-semibold text-alloy">
                Factory Verification Protocol
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Prior to customer delivery, all firmware undergoes memory leak validation, sensor
                communication verification, and 4-hour burn-in power cycle testing.
              </p>
            </div>

            <div className="rounded-xl border border-line bg-white p-5 shadow-xs">
              <span className="flex size-8 items-center justify-center rounded-lg bg-mineral text-alloy">
                <Clock size={18} strokeWidth={1.75} />
              </span>
              <h3 className="mt-3 font-display text-sm font-semibold text-alloy">
                14-Day Revision Window
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Customers enjoy a 14-day technical support window starting upon file provision or
                parcel delivery. Includes firmware clarifications, pinout questions, and IDE
                compilation support.
              </p>
            </div>

            <div className="rounded-xl border border-line bg-white p-5 shadow-xs">
              <span className="flex size-8 items-center justify-center rounded-lg bg-mineral text-alloy">
                <Headphones size={18} strokeWidth={1.75} />
              </span>
              <h3 className="mt-3 font-display text-sm font-semibold text-alloy">
                Structured Ticket Channel
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                For help with an existing purchase, open a support ticket with your order ID.
                Replies from our engineering desk stream directly into your workspace Messages.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={to("/dashboard/support")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-volt-action px-5 py-2.5 font-display text-sm font-semibold text-white shadow-xs hover:bg-volt-action-hover transition-colors"
            >
              <span>Open Support in Workspace</span>
              <ArrowRight size={15} aria-hidden="true" />
            </a>
            <a
              href={to("/faq")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-4 py-2.5 font-display text-sm font-semibold text-alloy hover:bg-mineral transition-colors"
            >
              <span>Review Help Center FAQs</span>
            </a>
          </div>
        </section>
      </Container>
    </div>
  );
}
