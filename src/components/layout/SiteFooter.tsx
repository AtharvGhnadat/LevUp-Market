import { ArrowUp } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { footerGroups } from "@/data/navigation";
import { to } from "@/lib/routes";
import { cn } from "@/lib/cn";

interface SiteFooterProps {
  currentPath?: string;
  showCta?: boolean;
}

export function SiteFooter(_props: SiteFooterProps = {}) {
  return (
    <footer className="site-footer bg-[#172f2c] text-[#c2d4cf] border-t border-[#264440]">
      {/* ── Brand and Navigation Grid ── */}
      <div className="mx-auto w-full max-w-337 px-5 pt-12 pb-10 sm:px-8 sm:pt-14 sm:pb-12 lg:pt-16 lg:pb-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand Column (Span 4 on desktop) */}
          <div className="sm:col-span-2 lg:col-span-4 lg:pr-8">
            <Logo tone="dark" />
            <p className="mt-4 max-w-sm font-sans text-sm leading-relaxed text-[#9bb3ad]">
              Ready-made engineering projects and custom development for students, makers, and
              innovators.
            </p>
            <div className="mt-4 flex items-center gap-2 font-mono text-xs text-[#829c96]">
              <span className="inline-block size-2 rounded-full bg-volt" aria-hidden="true" />
              <span>Engineering Marketplace Platform</span>
            </div>
          </div>

          {/* Navigation Columns (Span 8 on desktop: 3 columns approx 2.6 cols each) */}
          <div className="grid grid-cols-2 gap-8 sm:col-span-2 sm:grid-cols-3 lg:col-span-8">
            {footerGroups.map(({ title, links }, index) => (
              <nav
                key={title}
                aria-label={title}
                className={cn(
                  "flex flex-col",
                  index === 2 ? "col-span-2 sm:col-span-1" : "col-span-1",
                )}
              >
                <h2 className="font-display text-[0.9375rem] font-semibold tracking-[-0.01em] text-[#f1f2ec]">
                  {title}
                </h2>
                <ul
                  className={cn(
                    "mt-4 flex flex-col space-y-2.5",
                    index === 2 &&
                      "grid grid-cols-2 gap-x-4 gap-y-2.5 space-y-0 sm:flex sm:flex-col sm:space-y-2.5",
                  )}
                >
                  {links.map(({ label, href }) => (
                    <li key={label}>
                      <a
                        href={to(href)}
                        className="inline-flex min-h-7 items-center font-sans text-sm text-[#b6c8c4] transition-colors duration-150 hover:text-white focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt"
                      >
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        {/* ── Low-contrast Natural Separation ── */}
        <hr className="mt-12 mb-8 border-0 border-t border-[#264440] sm:mt-14" />

        {/* ── Understated Bottom Bar ── */}
        <div className="flex flex-col-reverse items-start justify-between gap-4 font-sans text-xs text-[#829c96] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} LevUp Projects. All rights reserved.</p>

          <p className="hidden font-mono text-xs text-[#738e87] md:block">
            Made for Engineers, by Engineers.
          </p>

          <a
            href="#page-top"
            onClick={() => {
              document.getElementById("page-top")?.focus();
            }}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-xs font-sans text-xs font-medium text-[#9bb3ad] transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt"
          >
            <span>Back to top</span>
            <ArrowUp size={13} strokeWidth={2} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
