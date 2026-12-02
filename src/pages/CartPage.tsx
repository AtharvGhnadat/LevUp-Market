import { ArrowRight, Box, Package, Pencil, ShoppingCart, Trash2 } from "lucide-react";
import { isPreviewProjectSlug, publishedProjectPath } from "@/catalog/catalog-state";
import { safeMediaUrl } from "@/catalog/project-detail-repository";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { cartSelections } from "@/commerce/cart-selection";
import { OrderSummary } from "@/commerce/OrderSummary";
import { useCommerceQuote } from "@/commerce/use-commerce-quote";
import { formatExactPrice } from "@/lib/format";
import { to } from "@/lib/routes";
import { useCart } from "@/state/cart";

export function CartPage() {
  const { items, remove } = useCart();
  const preview = items.filter((item) => isPreviewProjectSlug(item.slug));
  const regular = items.filter((item) => !isPreviewProjectSlug(item.slug));
  const selections = cartSelections(regular);
  const { state, retry } = useCommerceQuote(selections);
  const quote = state.status === "ready" ? state.value.quote : null;
  const previewTotal = preview.reduce(
    (total, item) =>
      total + (item.configuration?.configurationTotal ?? item.configuration?.packagePrice ?? 0),
    0,
  );

  return (
    <div className="bg-mineral py-8 sm:py-12">
      <Container className="max-w-6xl">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
          <div>
            <p className="mb-1 flex items-center gap-2 text-sm font-medium text-muted">
              <ShoppingCart className="size-4" aria-hidden="true" /> Review your selections
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Your shopping cart
            </h1>
          </div>
          <ButtonLink href={to("/projects")} variant="ghost">
            Continue browsing
          </ButtonLink>
        </header>
        {items.length === 0 ? (
          <section className="mx-auto mt-8 max-w-lg rounded-lg border border-line bg-white p-6 text-center sm:p-9">
            <Package className="mx-auto mb-3 size-8 text-volt-text" aria-hidden="true" />
            <h2 className="text-xl font-bold">Your cart is currently empty</h2>
            <p className="mt-2 text-muted">
              Choose a project and select an edition to get started.
            </p>
            <ButtonLink className="mt-5" href={to("/projects")}>
              Explore Projects <ArrowRight className="size-4" aria-hidden="true" />
            </ButtonLink>
          </section>
        ) : (
          <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(19rem,1fr)]">
            <ul
              aria-label="Cart items"
              className="min-w-0 divide-y divide-line rounded-lg border border-line bg-white"
            >
              {items.map((item) => {
                const line = quote?.items.find((value) => value.projectSlug === item.slug);
                const saved = item.configuration;
                const isPreview = isPreviewProjectSlug(item.slug);
                const href = isPreview
                  ? publishedProjectPath(item.slug)
                  : "/projects/" + encodeURIComponent(item.slug) + "?edit=cart#project-packages";
                const image = safeMediaUrl(saved?.imageUrl);
                const amount =
                  line?.lineTotalPaise ?? saved?.configurationTotal ?? saved?.packagePrice;
                const changed =
                  line &&
                  saved?.packagePrice != null &&
                  (line.unitPricePaise !== saved.packagePrice ||
                    line.deliveryFeePaise !== (saved.deliveryFeePaise ?? 0));
                return (
                  <li
                    key={item.slug}
                    className="grid min-w-0 grid-cols-[3.25rem_minmax(0,1fr)] gap-3 p-4 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:p-5"
                  >
                    <span className="relative grid aspect-square place-items-center overflow-hidden rounded-md bg-mineral-deep text-alloy-soft">
                      <Box className="size-5" aria-hidden="true" />
                      {image && (
                        <img
                          className="absolute inset-0 h-full w-full object-cover"
                          src={image}
                          alt=""
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.hidden = true;
                          }}
                        />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted">
                        {line?.projectId ??
                          saved?.projectId ??
                          (isPreview ? "Local test project" : "Saved project")}
                      </p>
                      <h2 className="mt-1 text-base font-bold wrap-anywhere">
                        <a className="hover:underline" href={to(href)}>
                          {line?.projectTitle ?? item.title}
                        </a>
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        {line?.packageName ?? saved?.packageName ?? "Select an edition"}
                        {(line?.deliveryMethodLabel ?? saved?.deliveryMethodLabel) &&
                          " · " + (line?.deliveryMethodLabel ?? saved?.deliveryMethodLabel)}
                      </p>
                      {line && (
                        <p className="mt-1 text-sm text-muted">
                          Edition {formatExactPrice(line.unitPricePaise)}
                          {line.requiresShippingAddress &&
                            " · Kit " + formatExactPrice(line.deliveryFeePaise)}
                          {" · Qty 1"}
                        </p>
                      )}
                      {changed && (
                        <p className="mt-1 text-sm font-semibold text-volt-text">
                          Price updated since you added this project.
                        </p>
                      )}
                      {!line && !isPreview && !cartSelections([item]) && (
                        <p className="mt-1 text-sm font-semibold text-volt-text">
                          Select an available edition again to continue.
                        </p>
                      )}
                      <div className="mt-1 flex flex-wrap gap-x-4">
                        <a
                          href={to(href)}
                          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-volt-text hover:underline"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" /> Edit configuration
                        </a>
                        <button
                          type="button"
                          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted hover:text-red-800"
                          aria-label={"Remove " + item.title}
                          onClick={() => remove(item.slug)}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" /> Remove
                        </button>
                      </div>
                    </div>
                    {amount != null && (
                      <div className="col-start-2 font-display font-bold tabular-nums sm:col-start-3">
                        {formatExactPrice(amount)}
                        {!line && !isPreview && (
                          <p className="font-sans text-xs font-normal text-muted">Saved price</p>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <aside className="space-y-4">
              {regular.length > 0 && (
                <OrderSummary quote={quote} lines={false}>
                  {state.status === "loading" && (
                    <p role="status" className="text-sm text-muted">
                      Checking current prices and availability…
                    </p>
                  )}
                  {state.status === "error" && (
                    <div role="alert">
                      <p className="text-sm text-volt-text">{state.message}</p>
                      <Button variant="ghost" onClick={retry}>
                        Check again
                      </Button>
                    </div>
                  )}
                  {!selections && (
                    <p className="text-sm text-volt-text">
                      Edit the highlighted selection before checkout.
                    </p>
                  )}
                  {quote && (
                    <ButtonLink className="w-full" href={to("/checkout")}>
                      Proceed to checkout <ArrowRight className="size-4" aria-hidden="true" />
                    </ButtonLink>
                  )}
                </OrderSummary>
              )}
              {preview.length > 0 && (
                <section className="space-y-3 rounded-lg border border-line bg-white p-4">
                  <h2 className="font-bold">Test cart summary</h2>
                  <p className="text-sm text-muted">
                    {preview.length} test {preview.length === 1 ? "item" : "items"} ·{" "}
                    {formatExactPrice(previewTotal)}
                  </p>
                  <ButtonLink
                    href={to("/checkout?catalog=preview")}
                    variant="outline"
                    className="w-full"
                  >
                    Proceed to Test Checkout
                  </ButtonLink>
                </section>
              )}
            </aside>
          </div>
        )}
      </Container>
    </div>
  );
}
