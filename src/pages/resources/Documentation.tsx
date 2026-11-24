import { useState, useEffect } from "react";
import {
  FileCode2,
  FolderTree,
  Terminal,
  Cpu,
  Wrench,
  AlertTriangle,
  Copy,
  Check,
  ArrowRight,
  ExternalLink,
  ShieldAlert,
  Headphones,
} from "lucide-react";
import { to } from "@/lib/routes";
import { documentationSections } from "@/data/resources-data";
import { Container } from "@/components/ui/Container";

export function Documentation() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (window.location.hash) {
      const id = window.location.hash.slice(1);
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, []);

  const repoSection = documentationSections[0];
  const toolchainSection = documentationSections[1];
  const schematicsSection = documentationSections[2];
  const troubleSection = documentationSections[3];

  function copyCode(text: string) {
    void navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="py-8 sm:py-12 lg:py-16">
      <Container size="content">
        {/* Breadcrumb Navigation */}
        <div className="mb-4 flex items-center gap-2 text-xs font-mono text-muted">
          <a href={to("/resources")} className="hover:text-alloy transition-colors">
            Resources
          </a>
          <span>/</span>
          <span className="text-alloy font-semibold">Documentation</span>
        </div>

        {/* Header */}
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-1 text-xs font-mono font-medium text-muted">
            <FileCode2 size={14} className="text-volt-action" strokeWidth={1.75} />
            <span>TECHNICAL SPECIFICATIONS &amp; IMPLEMENTATION</span>
          </div>
          <h1 className="mt-4 font-display text-hero font-semibold text-alloy">
            Technical Documentation
          </h1>
          <p className="mt-3 text-lg leading-relaxed text-muted">
            Implementation standards, directory structures, firmware flashing protocols, and
            hardware diagnostic guides for all ready-made and custom engineering projects.
          </p>
        </div>

        {/* Jump Navigation Pills */}
        <nav
          aria-label="Documentation navigation"
          className="mt-8 flex flex-wrap gap-2 rounded-xl border border-line bg-white p-2 shadow-xs"
        >
          {[
            { id: "repository-structure", label: "1. Repository Structure" },
            { id: "toolchain-setup", label: "2. Toolchain & Flashing" },
            { id: "schematic-conventions", label: "3. Circuit & Wiring Standards" },
            { id: "troubleshooting-matrix", label: "4. Troubleshooting Matrix" },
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

        {/* Section 1: Repository Directory Structure */}
        <section
          id="repository-structure"
          className="mt-14 scroll-mt-24 border-t border-line pt-10"
        >
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-volt-text">
              Section 01
            </span>
            <h2 className="mt-1 font-display text-2xl font-semibold text-alloy">
              {repoSection.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{repoSection.lead}</p>
          </div>

          <div className="mt-8 rounded-xl border border-line bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 border-b border-line pb-3">
              <FolderTree size={16} className="text-muted" strokeWidth={1.75} />
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
                Archive Hierarchy
              </span>
            </div>

            <div className="mt-4 space-y-2.5 font-mono text-xs">
              {repoSection.tree?.map((item) => (
                <div
                  key={item.path}
                  className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 rounded bg-mineral/40 px-3 py-2 border border-line/50"
                >
                  <span className="font-semibold text-alloy">{item.path}</span>
                  <span className="font-sans text-xs text-muted">{item.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Firmware Toolchains & Flashing */}
        <section id="toolchain-setup" className="mt-16 scroll-mt-24 border-t border-line pt-10">
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-volt-text">
              Section 02
            </span>
            <h2 className="mt-1 font-display text-2xl font-semibold text-alloy">
              {toolchainSection.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{toolchainSection.lead}</p>
          </div>

          {/* Stepper Cards */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {toolchainSection.steps?.map((step) => (
              <div key={step.step} className="rounded-xl border border-line bg-white p-5 shadow-xs">
                <span className="font-mono text-xs font-bold text-volt-action">
                  STEP {step.step}
                </span>
                <h3 className="mt-2 font-display text-sm font-semibold text-alloy">{step.name}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{step.desc}</p>
              </div>
            ))}
          </div>

          {/* Code Snippet Box */}
          {toolchainSection.codeSnippet && (
            <div className="mt-6 rounded-xl border border-alloy bg-alloy p-5 text-white shadow-card">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Terminal size={15} className="text-volt" strokeWidth={1.75} />
                  <span className="font-mono text-xs text-mineral/80">platformio.ini</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyCode(toolchainSection.codeSnippet!)}
                  className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-1 font-mono text-[11px] text-white hover:bg-white/20 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check size={12} className="text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={12} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="mt-4 overflow-x-auto font-mono text-xs text-mineral/90 leading-relaxed">
                <code>{toolchainSection.codeSnippet}</code>
              </pre>
            </div>
          )}
        </section>

        {/* Section 3: Circuit Schematics & Pin Mapping Conventions */}
        <section
          id="schematic-conventions"
          className="mt-16 scroll-mt-24 border-t border-line pt-10"
        >
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-volt-text">
              Section 03
            </span>
            <h2 className="mt-1 font-display text-2xl font-semibold text-alloy">
              {schematicsSection.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{schematicsSection.lead}</p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {schematicsSection.points?.map((pt) => (
              <div key={pt.title} className="rounded-xl border border-line bg-white p-5 shadow-xs">
                <h3 className="font-display text-sm font-semibold text-alloy">{pt.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted">{pt.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Diagnostic & Troubleshooting Matrix */}
        <section
          id="troubleshooting-matrix"
          className="mt-16 scroll-mt-24 border-t border-line pt-10"
        >
          <div className="max-w-3xl">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-volt-text">
              Section 04
            </span>
            <h2 className="mt-1 font-display text-2xl font-semibold text-alloy">
              {troubleSection.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{troubleSection.lead}</p>
          </div>

          <div className="mt-8 space-y-4">
            {troubleSection.items?.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-line bg-white p-5 shadow-xs transition-colors hover:border-alloy/30"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                    <AlertTriangle size={14} strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm font-semibold text-alloy">
                      {item.symptom}
                    </h3>
                    <div className="mt-2 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                      <div className="rounded bg-mineral/30 p-2.5 border border-line/50">
                        <span className="block font-mono text-[10px] uppercase font-semibold text-muted">
                          Probable Root Cause:
                        </span>
                        <p className="mt-1 text-alloy-soft">{item.cause}</p>
                      </div>
                      <div className="rounded bg-mineral/60 p-2.5 border border-line/60">
                        <span className="block font-mono text-[10px] uppercase font-semibold text-volt-action">
                          Recommended Action:
                        </span>
                        <p className="mt-1 text-alloy font-medium">{item.action}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Escalation CTA */}
        <section className="mt-14 rounded-2xl border border-line bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <h3 className="font-display text-lg font-semibold text-alloy">
                Encountering an Unresolved Hardware Fault?
              </h3>
              <p className="mt-1.5 text-sm text-muted leading-relaxed">
                If your project is within the 14-day revision window or exhibits defective hardware
                components, submit an inquiry with your serial monitor logs attached.
              </p>
            </div>
            <div className="shrink-0">
              <a
                href={to("/dashboard/support")}
                className="inline-flex items-center gap-2 rounded-lg bg-volt-action px-5 py-2.5 font-display text-sm font-semibold text-white shadow-xs hover:bg-volt-action-hover transition-colors"
              >
                <Headphones size={16} strokeWidth={1.75} />
                <span>Contact Engineering Support</span>
              </a>
            </div>
          </div>
        </section>
      </Container>
    </div>
  );
}
