import { ArrowUpRight, Package } from "lucide-react";
import { useState } from "react";
import type { MouseEvent } from "react";
import type { PublishedProject } from "@/catalog/catalog-repository";
import { catalogQuotePath, publishedProjectPath } from "@/catalog/catalog-state";
import { catalogDeliveryLabels, deliverableLabels } from "@/data/catalog-projects";
import { formatExactPrice } from "@/lib/format";
import { unsplash, unsplashSrcSet } from "@/lib/image";
import { to } from "@/lib/routes";

export function ProjectCover({
  imageId,
  imagePath,
  imageUrl,
  imageAlt = "",
  imageFocus,
  caption,
}: {
  imageId?: string;
  imagePath?: string;
  imageUrl?: string;
  imageAlt?: string;
  imageFocus?: string;
  caption?: string;
}) {
  const [failedImage, setFailedImage] = useState<string>();
  const source =
    imageUrl ?? (imagePath ? to(imagePath) : imageId ? unsplash(imageId, 640) : undefined);

  return (
    <figure className="relative grid aspect-4/3 w-full place-items-center overflow-hidden bg-mineral-deep">
      {source && failedImage !== source ? (
        <>
          <img
            src={source}
            srcSet={
              imageId && !imagePath && !imageUrl
                ? unsplashSrcSet(imageId, [360, 640, 960])
                : undefined
            }
            sizes="(min-width: 1440px) 390px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            alt={imageAlt}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: imageFocus }}
            onError={() => setFailedImage(source)}
            className="absolute inset-0 size-full object-cover"
          />
          {caption && (
            <figcaption className="absolute right-2 bottom-2 rounded-sm bg-alloy px-2 py-1 text-xs text-white">
              {caption}
            </figcaption>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center gap-2 text-xs text-muted">
          <Package aria-hidden="true" className="size-7 text-alloy/65" strokeWidth={1.4} />
          <span>No project image</span>
        </div>
      )}
    </figure>
  );
}

export function CatalogProjectCard({
  project,
  published = false,
  onOpen,
}: {
  project: PublishedProject & { imageAlt?: string; imageFocus?: string };
  published?: boolean;
  onOpen?: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const href = to(
    published
      ? `${publishedProjectPath(project.slug)}${onOpen ? "&fromCatalog=1" : ""}`
      : `/projects/${encodeURIComponent(project.slug)}`,
  );
  const canQuote =
    published &&
    !project.hasPackages &&
    (project.customizable || project.projectType !== "ready-made");
  const action = project.hasPackages
    ? "View packages"
    : canQuote
      ? "Request a quote"
      : "View details";
  const actionHref = project.hasPackages
    ? `${href}#project-packages`
    : canQuote
      ? to(catalogQuotePath(project))
      : href;
  const deliverable = project.deliverables[0];

  return (
    <article className="catalog-card flex h-full min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-white focus-within:border-alloy/50 hover:border-alloy/35">
      <a
        href={href}
        tabIndex={-1}
        aria-label={`Show project details for ${project.title}`}
        onClick={onOpen}
        className="catalog-card__cover block min-w-0"
      >
        <ProjectCover
          imageId={project.imageId}
          imagePath={project.imagePath}
          imageUrl={project.imageUrl}
          imageAlt={project.imagePath ? undefined : project.imageAlt}
          imageFocus={project.imagePath ? undefined : project.imageFocus}
          caption={
            project.preview
              ? "Illustrative image"
              : published && !project.imageUrl
                ? "Category image"
                : undefined
          }
        />
      </a>
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-(--catalog-card-padding,1rem)">
        <p
          className="catalog-card__category min-h-[1lh] truncate text-xs font-medium text-muted"
          title={project.categoryLabel}
        >
          {project.categoryLabel}
        </p>
        <h2 className="catalog-card__title mt-1 line-clamp-2 min-h-[2lh] font-display text-base leading-snug font-extrabold text-alloy [overflow-wrap:anywhere]">
          <a
            href={href}
            onClick={onOpen}
            className="catalog-card__title-link underline-offset-4 hover:underline"
          >
            {project.title}
          </a>
        </h2>
        <p className="catalog-card__summary mt-1.5 line-clamp-2 min-h-[2lh] text-sm leading-snug text-muted [overflow-wrap:anywhere]">
          {project.summary}
        </p>
        <p className="min-h-[1lh] truncate pt-2 text-xs font-medium text-alloy">
          {deliverable &&
            (Object.prototype.hasOwnProperty.call(deliverableLabels, deliverable)
              ? deliverableLabels[deliverable as keyof typeof deliverableLabels]
              : deliverable)}
        </p>
        <ul
          aria-label="Technologies"
          className="catalog-card__technologies mt-(--catalog-card-detail-gap,0.75rem) flex min-h-6 min-w-0 gap-1.5"
        >
          {project.technologies.slice(0, 3).map((technology, index) => (
            <li
              key={`${technology}-${index}`}
              title={technology}
              className="min-w-0 truncate rounded-sm bg-mineral px-1.5 py-0.5 text-xs font-medium text-alloy"
            >
              {technology}
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-(--catalog-card-detail-gap,0.75rem)">
          <div className="catalog-card__purchase flex items-end justify-between gap-2 border-t border-line pt-(--catalog-card-detail-gap,0.75rem)">
            <div className="min-w-0">
              <p className="catalog-card__delivery text-xs text-muted">
                {catalogDeliveryLabels[project.deliveryType]}
              </p>
              <p className="catalog-card__price mt-1 text-sm leading-tight font-semibold text-alloy tabular-nums">
                {project.startingPrice === null
                  ? canQuote
                    ? "Custom pricing"
                    : "Price unavailable"
                  : `${project.preview ? "Test price " : "From "}${formatExactPrice(project.startingPrice)}`}
              </p>
            </div>
            <a
              href={actionHref}
              onClick={onOpen}
              aria-label={`${action} for ${project.title}`}
              className="catalog-card__action inline-flex min-h-10 shrink-0 items-center justify-center gap-1 text-sm font-semibold text-alloy underline-offset-4 hover:text-copper-ink hover:underline"
            >
              {action} <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
