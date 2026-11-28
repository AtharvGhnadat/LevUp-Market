import { ArrowUp } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { footerGroups } from "@/data/navigation";
import { to } from "@/lib/routes";
import { cn } from "@/lib/cn";
import { ResourceLink } from "./ResourceLink";

interface SiteFooterProps {
  currentPath?: string;
  showCta?: boolean;
}

export function SiteFooter({ currentPath }: SiteFooterProps = {}) {
  const inResources = currentPath === "/resources" || currentPath?.startsWith("/resources/");
  return (
    <footer className="site-footer border-t border-[#264440] bg-[#172f2c] text-[#c2d4cf]">
      {/* ── Brand and Navigation Grid ── */}
      <div className="mx-auto w-full max-w-337 px-4 pt-10 pb-8 sm:px-8 sm:pt-14 sm:pb-12 lg:pt-16 lg:pb-14">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Brand Column (Span 4 on desktop) */}
          <div className="sm:col-span-2 lg:col-span-4 lg:pr-8">
            <Logo tone="dark" compactOnMobile={false} />
            <p className="mt-4 max-w-sm font-sans text-sm leading-relaxed text-[#9bb3ad]">
              Ready-made engineering projects and custom development for students, makers, and
              innovators.
            </p>
            <div className="mt-4 flex items-center gap-2 font-mono text-xs text-[#829c96]">
              <span className="inline-block size-2 rounded-full bg-volt" aria-hidden="true" />
              <span>Engineering Marketplace Platform</span>
            </div>
          </div>

          {/* Navigation Columns (Span 8 on desktop) */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:col-span-2 sm:grid-cols-3 sm:gap-8 lg:col-span-8">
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
                    "mt-3.5",
                    index === 2
                      ? "grid grid-cols-2 gap-x-4 gap-y-2 sm:flex sm:flex-col sm:gap-2.5"
                      : "flex flex-col gap-2 sm:gap-2.5",
                  )}
                >
                  {links.map(({ label, href }) => {
                    const destination =
                      inResources && href === "/dashboard/support" ? "/resources/support" : href;
                    const clientSide =
                      destination === "/resources" || destination.startsWith("/resources/");
                    const Link = clientSide ? ResourceLink : "a";
                    return (
                      <li key={label} className="min-w-0">
                        <Link
                          href={clientSide ? destination : to(destination)}
                          className="inline-flex min-h-8 max-w-full items-center font-sans text-[0.8125rem] text-[#b6c8c4] wrap-anywhere hover:text-white focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt sm:min-h-7 sm:text-sm motion-safe:transition-colors motion-safe:duration-150"
                        >
                          {label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        {/* ── Low-contrast Natural Separation ── */}
        <hr className="mt-10 mb-6 border-0 border-t border-[#264440] sm:mt-14 sm:mb-8" />

        {/* ── Understated Bottom Bar ── */}
        <div className="flex flex-col items-start justify-between gap-4 font-sans text-xs text-[#829c96] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} LevUp Projects. All rights reserved.</p>

          <p className="hidden font-mono text-xs text-[#738e87] md:block">
            Made for Engineers, by Engineers.
          </p>

          <a
            href="#page-top"
            onClick={() => {
              document.getElementById("page-top")?.focus();
            }}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#264440] bg-[#1c3834] px-3 font-sans text-xs font-medium text-[#b6c8c4] transition-colors duration-150 hover:border-[#395e5b] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt sm:min-h-8 sm:border-0 sm:bg-transparent sm:px-0"
          >
            <span>Back to top</span>
            <ArrowUp size={13} strokeWidth={2} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
