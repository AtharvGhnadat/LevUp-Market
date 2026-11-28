import { BookOpen, ChevronDown, Compass, FolderKanban, Info, Wrench, X } from "lucide-react";
import type { MouseEvent, Ref } from "react";
import {
  allProjectsLink,
  currentProjectLink,
  primaryNav,
  projectCategoryLinks,
} from "@/data/navigation";
import { to } from "@/lib/routes";
import { resourceNavCurrent } from "@/resources/navigation";
import { ResourceLink } from "./ResourceLink";

type Props = {
  ref: Ref<HTMLDialogElement>;
  currentPath: string;
  currentHref: string;
  onClose: () => void;
};

const primaryIcons: Record<string, typeof Wrench> = {
  "/custom-project": Wrench,
  "/#how-it-works": Compass,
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
      className="nav-dialog nav-drawer max-w-none overflow-y-auto rounded-xl border border-line bg-mineral p-0 text-alloy shadow-panel"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-4 py-2.5">
        <h2 id="mobile-menu-title" className="font-display text-base font-bold text-alloy">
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
        <h3 className="nav-group-title pt-1">Explore</h3>
        <ul className="space-y-0.5">
          <li className="mb-1 border-b border-line pb-1.5">
            <details className="group">
              <summary className="nav-panel-link cursor-pointer list-none justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <span className="inline-flex items-center gap-3">
                  <FolderKanban
                    aria-hidden="true"
                    className="size-[18px] shrink-0 text-muted"
                    strokeWidth={1.75}
                  />
                  <span>Projects</span>
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted transition-transform duration-150 group-open:rotate-180"
                  strokeWidth={1.75}
                />
              </summary>
              <ul className="mt-1 space-y-0.5 border-s border-line pb-1 ms-4 ps-2.5">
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
          {primaryNav.map(({ label, href }) => {
            const Icon = primaryIcons[href] ?? Compass;
            return (
              <li key={href}>
                <a
                  href={to(href)}
                  aria-current={currentHref === href ? "page" : undefined}
                  className="nav-panel-link gap-3"
                >
                  <Icon
                    aria-hidden="true"
                    className="size-[18px] shrink-0 text-muted"
                    strokeWidth={1.75}
                  />
                  <span>{label}</span>
                </a>
              </li>
            );
          })}
          <li>
            <ResourceLink
              href="/resources"
              className="nav-panel-link gap-3"
              aria-current={resourceNavCurrent(currentPath)}
            >
              <BookOpen
                aria-hidden="true"
                className="size-[18px] shrink-0 text-muted"
                strokeWidth={1.75}
              />
              <span>Resources</span>
            </ResourceLink>
          </li>
          <li>
            <a
              className="nav-panel-link gap-3"
              aria-current={currentPath === "/about" ? "page" : undefined}
              href={to("/about")}
            >
              <Info
                aria-hidden="true"
                className="size-[18px] shrink-0 text-muted"
                strokeWidth={1.75}
              />
              <span>About</span>
            </a>
          </li>
        </ul>
      </nav>
    </dialog>
  );
}
