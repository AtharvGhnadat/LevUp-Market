import { Home } from "lucide-react";
import { ResourceLink } from "@/components/layout/ResourceLink";
import { to } from "@/lib/routes";

export type ResourceCrumb = {
  label: string;
  href?: string;
};

export function ResourceBreadcrumb({
  items,
  showHomeIcon = true,
}: {
  items: ResourceCrumb[];
  showHomeIcon?: boolean;
}) {
  return (
    <nav aria-label="Breadcrumb" className="pb-3">
      <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        {items.map((item, index) => {
          const isResource =
            item.href === "/resources" || item.href?.startsWith("/resources/") === true;
          const linkClass =
            "inline-flex items-center gap-1.5 whitespace-nowrap hover:text-alloy focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-safe:transition-colors motion-safe:duration-150";
          const content = (
            <>
              {index === 0 && showHomeIcon && (
                <Home size={13} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
              )}
              <span>{item.label}</span>
            </>
          );
          return (
            <li key={`${index}-${item.label}`} className="flex min-w-0 items-center gap-2">
              {index > 0 && (
                <span aria-hidden="true" className="select-none text-muted/60">
                  /
                </span>
              )}
              {item.href ? (
                isResource ? (
                  <ResourceLink href={item.href} className={linkClass}>
                    {content}
                  </ResourceLink>
                ) : (
                  <a href={to(item.href)} className={linkClass}>
                    {content}
                  </a>
                )
              ) : (
                <span
                  aria-current="page"
                  className="max-w-[18rem] truncate font-semibold text-alloy sm:max-w-[30rem]"
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
