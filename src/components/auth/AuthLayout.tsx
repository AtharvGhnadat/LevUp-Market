import { ArrowLeft, Lock } from "lucide-react";
import "./credentials.css";
import { useEffect, useRef, type ReactNode } from "react";
import { to } from "@/lib/routes";

type Props = {
  title: string;
  description: string;
  children: ReactNode;
  alternate?: { href: string; label: string };
} & (
  | { mode: "login" | "signup"; guide?: never }
  | { mode?: undefined; guide: { title: string; description: string } }
);

export function AuthLayout({ title, description, guide, children, mode, alternate }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const previousTitle = useRef(title);
  useEffect(() => {
    const saved = document.title;
    document.title = `${title} · LevUp Projects`;
    if (previousTitle.current !== title) heading.current?.focus();
    previousTitle.current = title;
    return () => {
      document.title = saved;
    };
  }, [title]);
  const feature = Boolean(mode);
  const signup = mode === "signup";

  return (
    <div className="auth-viewport bg-mineral">
      <section
        aria-labelledby="auth-title"
        className={
          feature
            ? "credential-stage"
            : "auth-spread auth-service flex min-h-[calc(100dvh-4.5rem)] w-full items-center justify-center px-4 py-6"
        }
      >
        <div className={feature ? "credential-columns" : "contents"}>
          {/* ── Left Editorial Story (Professional & Balanced Product Design) ── */}
          {feature && (
            <aside className="credential-story">
              <div className="auth-editorial-panel">
                {/* Top Section */}
                <div className="auth-editorial-top">
                  <div className="auth-eyebrow-row">
                    <span className="auth-eyebrow-dash" aria-hidden="true" />
                    <span className="auth-eyebrow-text">LEVUP PROJECTS / ACCOUNT ACCESS</span>
                    <span className="auth-eyebrow-badge">HARDWARE REPOSITORY</span>
                  </div>

                  <div className="auth-editorial-header">
                    <h2 className="auth-editorial-title">
                      {signup ? "Create account." : "Welcome back."}
                    </h2>
                    <p className="auth-editorial-lead">
                      {signup
                        ? "Everything you need to ship hardware."
                        : "Your projects, all in one place."}
                    </p>
                    <p className="auth-editorial-desc">
                      {signup
                        ? "Join LevUp to access production-ready schematics, bench-tested firmware, verified BOMs, and direct custom development tracking."
                        : "Sign in to manage your purchased projects, download CAD & firmware packages, track custom builds, and get engineering support."}
                    </p>
                  </div>
                </div>

                {/* Center: Numbered Value Propositions with Tangible Deliverable Tags */}
                <div className="auth-editorial-list" role="list">
                  <div className="auth-editorial-divider" aria-hidden="true" />

                  <div className="auth-editorial-item" role="listitem">
                    <span className="auth-num">01</span>
                    <span className="auth-num-bar" aria-hidden="true" />
                    <div className="auth-num-body">
                      <h3 className="auth-num-title">Project library & schematics</h3>
                      <p className="auth-num-desc">
                        Production KiCad/Altium files, verified BOM with active distributor part
                        numbers, and multi-sheet PDFs.
                      </p>
                      <div className="auth-tags-row">
                        <span className="auth-tag">KiCad & Altium</span>
                        <span className="auth-tag">Interactive BOM</span>
                        <span className="auth-tag">Firmware C++</span>
                      </div>
                    </div>
                  </div>

                  <div className="auth-editorial-divider" aria-hidden="true" />

                  <div className="auth-editorial-item" role="listitem">
                    <span className="auth-num">02</span>
                    <span className="auth-num-bar" aria-hidden="true" />
                    <div className="auth-num-body">
                      <h3 className="auth-num-title">Custom development tracking</h3>
                      <p className="auth-num-desc">
                        Submit custom specifications, review schematic milestones, and direct
                        revisions with our lab.
                      </p>
                      <div className="auth-tags-row">
                        <span className="auth-tag">Milestone Tracking</span>
                        <span className="auth-tag">3D CAD / Enclosures</span>
                        <span className="auth-tag">DRC Clean</span>
                      </div>
                    </div>
                  </div>

                  <div className="auth-editorial-divider" aria-hidden="true" />

                  <div className="auth-editorial-item" role="listitem">
                    <span className="auth-num">03</span>
                    <span className="auth-num-bar" aria-hidden="true" />
                    <div className="auth-num-body">
                      <h3 className="auth-num-title">Direct engineering support</h3>
                      <p className="auth-num-desc">
                        Get firmware flashing assistance, hardware troubleshooting, and component
                        substitution guidance.
                      </p>
                      <div className="auth-tags-row">
                        <span className="auth-tag">Bench Tested</span>
                        <span className="auth-tag">Hardware Verification</span>
                        <span className="auth-tag">1-on-1 Guidance</span>
                      </div>
                    </div>
                  </div>

                  <div className="auth-editorial-divider" aria-hidden="true" />
                </div>

                {/* Bottom Section: Verified Deliverables Card & Tagline */}
                <div className="auth-editorial-bottom">
                  <div className="auth-assurance-card">
                    <div className="auth-assurance-header">
                      <span className="auth-assurance-label">VERIFIED DELIVERABLES</span>
                      <span className="auth-assurance-status">
                        <span className="auth-status-dot" aria-hidden="true" />
                        BENCH VALIDATED
                      </span>
                    </div>
                    <div className="auth-assurance-grid">
                      <div className="auth-assurance-cell">
                        <span className="auth-assurance-val">100%</span>
                        <span className="auth-assurance-sub">Tested Source</span>
                      </div>
                      <div className="auth-assurance-vbar" aria-hidden="true" />
                      <div className="auth-assurance-cell">
                        <span className="auth-assurance-val">4-Layer</span>
                        <span className="auth-assurance-sub">Gerber RS-274X</span>
                      </div>
                      <div className="auth-assurance-vbar" aria-hidden="true" />
                      <div className="auth-assurance-cell">
                        <span className="auth-assurance-val">Direct</span>
                        <span className="auth-assurance-sub">Engineer Handoff</span>
                      </div>
                    </div>
                  </div>

                  <p className="auth-editorial-tagline">
                    Built for engineers, students and makers.
                  </p>
                </div>
              </div>
            </aside>
          )}

          {/* ── Right Form Card (1:1 matching reference mockup) ── */}
          <div className={feature ? "credential-card" : "auth-form-panel customer-enter"}>
            {!feature && (
              <a
                href={to("/projects")}
                className="workspace-back mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-alloy"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                Project catalog
              </a>
            )}
            <div className={feature ? "credential-card-header" : undefined}>
              <h1
                ref={heading}
                id="auth-title"
                tabIndex={-1}
                className={feature ? "auth-card-title" : "auth-heading"}
                aria-label={feature ? (signup ? "Create Account" : "Sign In") : title}
              >
                {feature ? (signup ? "Sign up" : "Sign in") : title}
              </h1>
              <p
                className={
                  feature
                    ? "auth-card-intro"
                    : "mt-1 mb-4 max-w-[45ch] text-xs leading-relaxed text-muted sm:text-sm"
                }
              >
                {feature
                  ? signup
                    ? "A faster way to shop and manage projects."
                    : "Access your LevUp Projects account."
                  : description}
              </p>
            </div>
            {children}
            {alternate && (
              <div className={feature ? "credential-card-footer" : undefined}>
                <span className="text-xs text-muted">
                  {signup ? "Already have an account?" : "New to LevUp Projects?"}{" "}
                </span>
                <a
                  href={alternate.href}
                  className="text-xs font-semibold text-volt-text hover:underline"
                  aria-label={signup ? "Sign In" : "Create Account"}
                >
                  {signup ? "Sign in" : "Create an account"}
                  {!feature && <span aria-hidden="true"> &rarr;</span>}
                </a>
              </div>
            )}
            {feature && (
              <div className="auth-card-security">
                <Lock size={12} aria-hidden="true" />
                <span>Secure account access</span>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
