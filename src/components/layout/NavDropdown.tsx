import { ArrowRight, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
  allProjectsLink,
  currentProjectLink,
  projectCategoryLinks,
  resourceLinks,
} from "@/data/navigation";
import { cn } from "@/lib/cn";
import { to } from "@/lib/routes";

export function NavDropdown({
  currentPath,
  resources = false,
}: {
  currentPath: string;
  resources?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const inProjects = currentPath === "/projects" || currentPath.startsWith("/projects/");
  const isResourceActive =
    currentPath.startsWith("/resources") || currentPath === "/faq" || currentPath === "/docs";
  const selectedHref = resources
    ? currentPath
    : currentProjectLink(currentPath, window.location.search);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
          setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          setOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-current={(resources ? isResourceActive : inProjects) ? "location" : undefined}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          setOpen((value) => !value);
        }}
        className="nav-site-link"
      >
        {resources ? "Resources" : "Projects"}
        <ChevronDown
          aria-hidden="true"
          className={cn("size-4 transition-transform duration-150", open && "rotate-180")}
          strokeWidth={1.75}
        />
      </button>

      {/* Dropdown Menu Flyout */}
      <div
        id={menuId}
        hidden={!open}
        className={cn(
          "nav-flyout absolute start-0 top-full z-50 mt-2 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-xl border border-line bg-white shadow-panel",
          resources ? "w-[22rem] sm:w-[24rem]" : "w-[25rem] p-2",
        )}
      >
        {resources ? (
          /* Structured Resources Menu */
          <div>
            <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
              <span className="font-mono text-[11px] font-semibold tracking-wider uppercase text-muted">
                Resources
              </span>
              <a
                href={to("/resources")}
                aria-current={selectedHref === "/resources" ? "page" : undefined}
                className="inline-flex items-center gap-1 font-display text-xs font-semibold text-[#DE5D28] transition-colors hover:text-[#C94E1B]"
                onClick={() => setOpen(false)}
              >
                <span>All resources</span>
                <ArrowRight size={13} aria-hidden="true" />
              </a>
            </div>

            <ul className="p-1.5 space-y-1">
              {resourceLinks.map((item) => {
                const Icon = item.icon;
                const isSelected = selectedHref === item.href;
                return (
                  <li key={item.href}>
                    <a
                      href={to(item.href)}
                      aria-current={isSelected ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "group flex items-start gap-3 rounded-lg p-2.5 transition-colors duration-150",
                        isSelected
                          ? "bg-mineral border-s-2 border-s-[#DE5D28]"
                          : "hover:bg-mineral-deep/70",
                      )}
                    >
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-mineral text-alloy transition-colors duration-150 group-hover:border-[#DE5D28]/40 group-hover:bg-[#DE5D28]/10 group-hover:text-[#DE5D28]">
                        <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="block font-display text-sm font-semibold text-alloy transition-colors duration-150 group-hover:text-[#DE5D28]">
                          {item.label}
                        </span>
                        <span className="block font-sans text-xs text-muted leading-relaxed mt-0.5">
                          {item.description}
                        </span>
                      </div>
                    </a>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-line px-3 py-2 min-[80rem]:hidden">
              <a
                href={to("/about")}
                className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs font-medium text-alloy transition-colors hover:bg-mineral hover:text-[#DE5D28]"
                onClick={() => setOpen(false)}
              >
                <span>About LevUp Projects</span>
                <ArrowRight size={13} aria-hidden="true" />
              </a>
            </div>
          </div>
        ) : (
          /* Projects Menu */
          <>
            <a
              href={to(allProjectsLink.href)}
              aria-current={selectedHref === allProjectsLink.href ? "page" : undefined}
              className="nav-panel-link justify-between"
              onClick={() => setOpen(false)}
            >
              {allProjectsLink.label}
              <ArrowRight aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
            </a>
            <ul className="mt-2 grid grid-cols-2 gap-1 border-t border-line pt-2">
              {projectCategoryLinks.map(({ href, label }) => (
                <li key={href}>
                  <a
                    href={to(href)}
                    aria-current={selectedHref === href ? "page" : undefined}
                    className="nav-panel-link h-full"
                    onClick={() => setOpen(false)}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
