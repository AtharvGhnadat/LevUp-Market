import { ArrowRight, Package, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { isPreviewProjectSlug, publishedProjectPath } from "@/catalog/catalog-state";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CheckoutLayout, ConfigurationLabel, ProjectThumbnail } from "@/commerce/CheckoutLayout";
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
  const [removing, setRemoving] = useState<string[]>([]);
  const timers = useRef(new Map<string, number>());
  const browsingRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const id of pending.values()) window.clearTimeout(id);
      if (pending.size) remove(...pending.keys());
      pending.clear();
    };
  }, [remove]);

  function removeItem(slug: string) {
    if (timers.current.has(slug)) return;
    setRemoving((current) => [...current, slug]);
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 170;
    timers.current.set(
      slug,
      window.setTimeout(() => {
        if (document.activeElement?.closest("[data-cart-removing]")) browsingRef.current?.focus();
        timers.current.delete(slug);
        remove(slug);
        setRemoving((current) => current.filter((item) => item !== slug));
      }, delay),
    );
  }
  const previewTotal = preview.reduce(
    (total, item) =>
      total + (item.configuration?.configurationTotal ?? item.configuration?.packagePrice ?? 0),
    0,
  );

  return (
    <CheckoutLayout
      step="Cart"
      title="Your shopping cart"
      action={
        <a
          ref={browsingRef}
          href={to("/projects")}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-volt-text hover:underline"
        >
          Continue browsing
        </a>
      }
    >
      {items.length === 0 ? (
        <section className="mx-auto mt-8 max-w-lg rounded-lg border border-line bg-white p-6 text-center sm:p-9">
          <Package className="mx-auto mb-3 size-8 text-volt-text" aria-hidden="true" />
          <h2 className="text-xl font-bold">Your cart is currently empty</h2>
          <p className="mt-2 text-muted">Choose a project and select an edition to get started.</p>
          <ButtonLink className="mt-5" href={to("/projects")}>
            Explore Projects <ArrowRight className="size-4" aria-hidden="true" />
          </ButtonLink>
        </section>
      ) : (
        <div className="commerce-grid">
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
                  data-cart-removing={removing.includes(item.slug) || undefined}
                  className="commerce-cart-row"
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="grid min-w-0 grid-cols-[3.25rem_minmax(0,1fr)] items-start gap-x-3 gap-y-0.5 px-3 py-3 sm:grid-cols-[4.75rem_minmax(0,1fr)_auto] sm:px-4">
                      <ProjectThumbnail imageUrl={saved?.imageUrl} />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-muted">
                          {saved?.categoryLabel ??
                            line?.projectId ??
                            saved?.projectId ??
                            (isPreview ? "Local test project" : "Saved project")}
                        </p>
                        <h2 className="mt-1 text-base font-bold wrap-anywhere">
                          <a className="hover:underline" href={to(href)}>
                            {line?.projectTitle ?? item.title}
                          </a>
                        </h2>
                        <ConfigurationLabel
                          edition={line?.packageName ?? saved?.packageName ?? "Select an edition"}
                          delivery={line?.deliveryMethodLabel ?? saved?.deliveryMethodLabel}
                        />
                        {line?.requiresShippingAddress && (
                          <p className="mt-1 text-sm text-muted">
                            Edition {formatExactPrice(line.unitPricePaise)}
                            {" · Kit " + formatExactPrice(line.deliveryFeePaise)}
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
                        <div className="flex flex-wrap gap-x-4">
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
                            aria-disabled={removing.includes(item.slug)}
                            onClick={() => {
                              if (!removing.includes(item.slug)) removeItem(item.slug);
                            }}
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
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <aside
            className={preview.length === 0 && quote ? "commerce-sticky space-y-4" : "space-y-4"}
          >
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
                {quote && removing.length === 0 && (
                  <ButtonLink className="w-full" href={to("/checkout")} data-app-navigation>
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
    </CheckoutLayout>
  );
}
