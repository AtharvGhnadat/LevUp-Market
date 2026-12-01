import { ArrowLeft, ChevronRight, Home } from "lucide-react";
import { catalogReturnPath } from "@/catalog/catalog-position";
import { to } from "@/lib/routes";

type ProjectBreadcrumbProps = {
  slug: string;
  categorySlug: string;
  categoryLabel: string;
  projectTitle: string;
};

export function ProjectBreadcrumb({
  slug,
  categorySlug,
  categoryLabel,
  projectTitle,
}: ProjectBreadcrumbProps) {
  const returnHref = catalogReturnPath(slug);
  const showBackToResults = returnHref !== to("/projects");

  const items = [
    { label: "Home", href: "/" },
    { label: "Projects", href: "/projects" },
    {
      label: categoryLabel,
      href: `/projects?category=${encodeURIComponent(categorySlug)}`,
    },
    { label: projectTitle },
  ];

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5 font-sans"
    >
      <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
        {items.map((item, index) => (
          <li key={item.label} className="flex min-w-0 items-center gap-2">
            {index > 0 && (
              <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted/65" />
            )}
            {item.href ? (
              <a
                href={to(item.href)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-volt-text focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
              >
                {index === 0 && <Home aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />}
                <span>{item.label}</span>
              </a>
            ) : (
              <span
                aria-current="page"
                className="max-w-[16rem] truncate font-semibold text-alloy sm:max-w-[26rem]"
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>

      {showBackToResults && (
        <a
          href={returnHref}
          className="inline-flex shrink-0 items-center gap-1.5 font-sans text-xs font-medium text-alloy hover:text-volt-text focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
          Back to results
        </a>
      )}
    </nav>
  );
}
