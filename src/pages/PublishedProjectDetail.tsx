import { ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect } from "react";
import { catalogReturnPath } from "@/catalog/catalog-position";
import { loadPublishedProject } from "@/catalog/catalog-repository";
import { catalogQuotePath } from "@/catalog/catalog-state";
import { useCatalogQuery } from "@/catalog/use-catalog-query";
import { ProjectCover } from "@/components/catalog/CatalogProjectCard";
import { CatalogStatus } from "@/components/catalog/CatalogStates";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import {
  catalogDeliveryLabels,
  deliverableLabels,
  difficultyLabels,
  projectTypeLabels,
} from "@/data/catalog-projects";
import { formatExactPrice } from "@/lib/format";
import { to } from "@/lib/routes";
import { useCart } from "@/state/cart";

export function PublishedProjectDetail({ slug }: { slug: string }) {
  const load = useCallback((signal: AbortSignal) => loadPublishedProject(slug, signal), [slug]);
  const { state, retry } = useCatalogQuery(load);
  const data = state.status === "ready" ? state.data : null;
  const cart = useCart();
  const returnHref = catalogReturnPath(slug);

  useEffect(() => {
    if (!data) return;
    const previousTitle = document.title;
    document.title = `${data.project.title} | LevUp Projects`;
    return () => {
      document.title = previousTitle;
    };
  }, [data]);

  useLayoutEffect(() => {
    if (!data?.packages.length || location.hash !== "#project-packages") return;
    const packages = document.getElementById("project-packages");
    packages?.focus({ preventScroll: true });
    packages?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [data]);

  return (
    <Container className="py-6 text-alloy sm:py-10">
      <a
        href={returnHref}
        className="mb-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {returnHref === to("/projects") ? "All projects" : "Back to results"}
      </a>
      {state.status === "loading" ? (
        <p role="status" className="py-10 text-muted">
          Loading project details…
        </p>
      ) : state.status === "error" ? (
        <CatalogStatus kind="error" onAction={retry} />
      ) : data ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <div className="overflow-hidden rounded-lg border border-line">
            <ProjectCover
              imageId={data.project.imageId}
              imagePath={data.project.imagePath}
              imageUrl={data.project.imageUrl}
              caption={
                data.project.preview
                  ? "Illustrative image"
                  : data.project.imageUrl
                    ? undefined
                    : "Category image"
              }
            />
          </div>
          <div className="min-w-0 space-y-6 [overflow-wrap:anywhere]">
            <header>
              <p className="text-sm font-semibold text-copper-ink">{data.project.categoryLabel}</p>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                {data.project.title}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-muted">{data.project.summary}</p>
              {data.project.preview && (
                <p className="mt-3 text-sm font-semibold text-copper-ink">Local preview concept</p>
              )}
            </header>
            <dl className="grid grid-cols-2 gap-3 border-y border-line py-4 text-sm sm:grid-cols-3">
              {[
                ["Project type", projectTypeLabels[data.project.projectType]],
                ["Delivery", catalogDeliveryLabels[data.project.deliveryType]],
                ["Difficulty", difficultyLabels[data.project.difficulty]],
              ].map(([name, value]) => (
                <div key={name}>
                  <dt className="text-muted">{name}</dt>
                  <dd className="mt-1 font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            {data.project.technologies.length > 0 && (
              <section aria-labelledby="project-technologies">
                <h2 id="project-technologies" className="font-display text-lg font-bold">
                  Technologies
                </h2>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {data.project.technologies.map((value, index) => (
                    <li
                      key={`${value}-${index}`}
                      className="rounded-sm border border-line bg-white px-2 py-1 text-sm"
                    >
                      {value}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {data.project.deliverables.length > 0 && (
              <section aria-labelledby="project-deliverables">
                <h2 id="project-deliverables" className="font-display text-lg font-bold">
                  {data.project.preview ? "Suggested deliverables" : "Deliverables"}
                </h2>
                <Deliverables items={data.project.deliverables} />
              </section>
            )}
            {data.packages.length > 0 && (
              <section
                id="project-packages"
                tabIndex={-1}
                aria-labelledby="project-packages-heading"
                className="scroll-mt-3"
              >
                <h2 id="project-packages-heading" className="font-display text-lg font-bold">
                  Packages
                </h2>
                <ul className="mt-3 grid gap-3">
                  {data.packages.map((item) => (
                    <li key={item.id} className="rounded-lg border border-line bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display font-extrabold">{item.name}</h3>
                        <p className="text-sm font-semibold">
                          {formatExactPrice(item.price_paise)}
                        </p>
                      </div>
                      <p className="mt-1 text-sm text-muted">{item.short_description}</p>
                      <Deliverables items={item.deliverables} />
                      <p className="mt-3 border-t border-line pt-3 text-sm text-muted">
                        {catalogDeliveryLabels[data.project.deliveryType]}.{" "}
                        {data.project.preview
                          ? "Sample delivery terms."
                          : "Delivery date is confirmed before purchase."}
                      </p>
                      {item.support_days !== undefined && item.free_revisions !== undefined && (
                        <p className="mt-1 text-sm text-muted">
                          Support:{" "}
                          {item.support_days > 0 ? `${item.support_days} days` : "None included"}.{" "}
                          Included revisions: {item.free_revisions}
                          {item.free_revisions > 0 &&
                            item.revision_window_days !== undefined &&
                            ` within ${item.revision_window_days} days`}
                          .
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {!data.packages.length && data.project.startingPrice !== null && (
              <p className="font-semibold">From {formatExactPrice(data.project.startingPrice)}</p>
            )}
            <p className="text-sm text-muted">
              {data.project.preview
                ? "Sample prices for local test orders. Checkout never collects payment."
                : "Online checkout is currently unavailable for this project."}
            </p>
            {data.project.preview && data.packages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    const [selected] = data.packages;
                    cart.add(data.project.slug, data.project.title, {
                      packageId: selected.id,
                      packageName: selected.name,
                      packagePrice: selected.price_paise,
                      configurationTotal: selected.price_paise,
                    });
                  }}
                  variant="ink"
                >
                  Add to cart
                </Button>
                {cart.has(data.project.slug) && (
                  <ButtonLink href={to("/cart")} variant="outline">
                    View cart
                  </ButtonLink>
                )}
              </div>
            )}
            {!data.project.preview &&
              (data.project.customizable ||
                (data.packages.length === 0 && data.project.projectType !== "ready-made")) && (
                <ButtonLink href={to(catalogQuotePath(data.project))} variant="ink">
                  Request a quote
                </ButtonLink>
              )}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-line bg-white p-6">
          <h1 className="font-display text-2xl font-extrabold">Project not found</h1>
          <p className="mt-2 text-sm text-muted">
            This project is currently unavailable in the catalog.
          </p>
        </div>
      )}
    </Container>
  );
}

function Deliverables({ items }: { items: string[] }) {
  return (
    <ul className="mt-2 list-inside list-disc text-sm leading-relaxed text-muted">
      {items.map((item, index) => (
        <li key={`${item}-${index}`}>
          {Object.prototype.hasOwnProperty.call(deliverableLabels, item)
            ? deliverableLabels[item as keyof typeof deliverableLabels]
            : item}
        </li>
      ))}
    </ul>
  );
}
