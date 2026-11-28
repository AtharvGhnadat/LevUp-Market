import { ArrowRight, ShoppingCart, Trash2 } from "lucide-react";
import { isPreviewProjectSlug, publishedProjectPath } from "@/catalog/catalog-state";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { formatPrice } from "@/lib/format";
import { to } from "@/lib/routes";
import { useCart, type CartItem } from "@/state/cart";

export function CartPage() {
  const { items, remove } = useCart();

  const previewItems = items.filter((item) => isPreviewProjectSlug(item.slug));
  const regularItems = items.filter((item) => !isPreviewProjectSlug(item.slug));

  return (
    <div className="min-h-screen bg-mineral py-10 sm:py-14">
      <Container>
        <div className="border-b border-line pb-6">
          <h1 className="font-display text-2xl font-semibold tracking-[-0.015em] text-alloy sm:text-3xl">
            Your Shopping Cart
          </h1>
        </div>

        {items.length === 0 ? (
          <div className="mx-auto mt-12 max-w-lg rounded-xl border border-line bg-white p-12 text-center shadow-card">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-mineral text-muted">
              <ShoppingCart className="h-6 w-6" strokeWidth={1.75} />
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold text-alloy">
              Your cart is currently empty
            </h2>
            <p className="mt-1.5 font-sans text-xs text-muted">
              Explore our project catalog to find ready-to-use academic solutions and packages.
            </p>
            <div className="mt-6">
              <ButtonLink href={to("/projects")} variant="primary" size="lg">
                Explore Projects
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </ButtonLink>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Cart Items List */}
            <div className="lg:col-span-8">
              <div className="divide-y divide-line/60 overflow-hidden rounded-xl border border-line bg-white shadow-card">
                {items.map((item) => {
                  const preview = isPreviewProjectSlug(item.slug);

                  return (
                    <div
                      key={item.slug}
                      className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:p-6"
                    >
                      <div className="flex-1 space-y-1">
                        <span className="inline-block rounded-md bg-mineral px-2.5 py-0.5 font-mono text-[0.6875rem] font-medium text-alloy">
                          {preview ? "Test package" : item.configuration?.packageName || "Elite"}
                        </span>
                        {item.configuration?.deliveryMethodLabel && (
                          <span className="ml-2 inline-block rounded-md bg-mineral-deep px-2.5 py-0.5 text-[0.6875rem] font-medium text-muted">
                            {item.configuration.deliveryMethodLabel}
                          </span>
                        )}
                        <h2 className="font-display text-base font-semibold text-alloy">
                          <a
                            href={to(
                              preview
                                ? publishedProjectPath(item.slug)
                                : `/projects/${encodeURIComponent(item.slug)}`,
                            )}
                            className="transition-colors duration-150 hover:text-volt-text"
                          >
                            {item.title}
                          </a>
                        </h2>
                        <p className="font-sans text-xs text-muted">
                          {preview
                            ? "Local test order"
                            : "Deliverables, documentation, and support scope follow the selected package."}
                        </p>
                      </div>

                      <div className="flex w-full items-center justify-between gap-3 pt-2 sm:w-auto sm:flex-col sm:items-end sm:pt-0">
                        <span className="font-display text-base font-semibold text-alloy tabular-nums">
                          {formatPrice(cartItemPrice(item))}
                        </span>
                        <button
                          type="button"
                          onClick={() => remove(item.slug)}
                          className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors duration-150 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 lg:col-span-4">
              {previewItems.length > 0 && <CartSummary items={previewItems} preview />}
              {regularItems.length > 0 && <CartSummary items={regularItems} />}
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}

function cartItemPrice(item: CartItem) {
  return (
    item.configuration?.configurationTotal ??
    item.configuration?.packagePrice ??
    (isPreviewProjectSlug(item.slug) ? 0 : 249900)
  );
}

function CartSummary({ items, preview = false }: { items: CartItem[]; preview?: boolean }) {
  const totalPaise = items.reduce((sum, item) => sum + cartItemPrice(item), 0);
  return (
    <section className="rounded-xl border border-line bg-white p-4 shadow-card sm:p-6">
      <h2 className="font-display text-lg font-semibold text-alloy">
        {preview ? "Test cart summary" : "Cart Summary"}
      </h2>
      <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
        <div className="flex justify-between text-muted">
          <dt>Selected items</dt>
          <dd className="font-medium text-alloy tabular-nums">{items.length}</dd>
        </div>
        <div className="flex justify-between border-t border-line/60 pt-2 font-display text-base font-semibold text-alloy">
          <dt>{preview ? "Test total" : "Total"}</dt>
          <dd className="text-volt-text tabular-nums">{formatPrice(totalPaise)}</dd>
        </div>
      </dl>
      <ButtonLink
        href={to(preview ? "/checkout?catalog=preview" : "/checkout")}
        variant="primary"
        size="lg"
        className="mt-5 w-full justify-center"
      >
        {preview ? "Proceed to Test Checkout" : "Proceed to Checkout"}
        <ArrowRight aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
      </ButtonLink>
    </section>
  );
}
