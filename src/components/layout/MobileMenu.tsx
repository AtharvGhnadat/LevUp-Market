import { ChevronDown, X } from "lucide-react";
import type { MouseEvent, Ref } from "react";
import {
  allProjectsLink,
  currentProjectLink,
  primaryNav,
  projectCategoryLinks,
  resourceLinks,
} from "@/data/navigation";
import { to } from "@/lib/routes";

type Props = {
  ref: Ref<HTMLDialogElement>;
  currentPath: string;
  currentHref: string;
  onClose: () => void;
};

export function MobileMenu({ ref, currentPath, currentHref, onClose }: Props) {
  const selectedHref = currentProjectLink(currentPath, window.location.search);

  function onClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) {
      event.currentTarget.close();
      return;
    }

    if (
      event.target instanceof Element &&
      event.target.closest("a[href]") &&
      event.button === 0 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.currentTarget.close();
    }
  }

  return (
    <dialog
      ref={ref}
      id="mobile-menu"
      aria-labelledby="mobile-menu-title"
      onClose={onClose}
      onClick={onClick}
      className="nav-dialog nav-drawer max-w-none overflow-y-auto rounded-lg border border-line bg-mineral p-0 text-alloy shadow-card"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-mineral px-4 py-2">
        <h2 id="mobile-menu-title" className="text-lg font-semibold">
          Site navigation
        </h2>
        <button
          type="button"
          className="nav-icon-control"
          aria-label="Close menu"
          data-initial-focus
          onClick={(event) => event.currentTarget.closest("dialog")?.close()}
        >
          <X aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
        </button>
      </div>

      <nav aria-label="Mobile" className="p-3">
        <h3 className="nav-group-title">Explore</h3>
        <ul>
          <li className="mb-1 border-b border-line pb-1">
            <details className="group">
              <summary className="nav-panel-link cursor-pointer list-none justify-between [&::-webkit-details-marker]:hidden">
                Projects
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 transition-transform duration-150 group-open:rotate-180"
                  strokeWidth={1.75}
                />
              </summary>
              <ul className="space-y-1 border-s border-line pb-1 ms-3 ps-2">
                {[allProjectsLink, ...projectCategoryLinks].map(({ href, label }) => (
                  <li key={href}>
                    <a
                      href={to(href)}
                      aria-current={selectedHref === href ? "page" : undefined}
                      className="nav-panel-link"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          </li>
          {primaryNav.map(({ label, href }) => (
            <li key={href}>
              <a
                href={to(href)}
                aria-current={currentHref === href ? "page" : undefined}
                className="nav-panel-link"
              >
                {label}
              </a>
            </li>
          ))}
          <li>
            <details className="group">
              <summary className="nav-panel-link cursor-pointer list-none justify-between">
                Resources
                <ChevronDown size={16} aria-hidden="true" className="group-open:rotate-180" />
              </summary>
              <ul className="ms-3 border-s border-line ps-2 space-y-1 py-1">
                {resourceLinks.map(({ href, label, description, icon: Icon }) => (
                  <li key={href}>
                    <a
                      className="group flex items-start gap-2.5 rounded-md p-2 transition-colors hover:bg-mineral-deep"
                      aria-current={currentPath === href ? "page" : undefined}
                      href={to(href)}
                    >
                      <Icon
                        size={15}
                        className="mt-0.5 text-[#DE5D28] shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="block font-display text-sm font-semibold text-alloy group-hover:text-volt-action">
                          {label}
                        </span>
                        <span className="block font-sans text-xs text-muted leading-tight mt-0.5">
                          {description}
                        </span>
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          </li>
          <li>
            <a
              className="nav-panel-link"
              aria-current={currentPath === "/about" ? "page" : undefined}
              href={to("/about")}
            >
              About
            </a>
          </li>
        </ul>
      </nav>
    </dialog>
  );
}
