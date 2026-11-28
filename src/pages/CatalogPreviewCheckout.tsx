import { ArrowLeft, CircleCheck } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { loadProjectDetailFromDb } from "@/catalog/project-detail-repository";
import { useCatalogQuery } from "@/catalog/use-catalog-query";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { formatExactPrice } from "@/lib/format";
import { to } from "@/lib/routes";
import { useCart, type CartItem } from "@/state/cart";

const receiptKey = "levup-local-test-order";

type OrderLine = { slug: string; title: string; amount: number };
type Receipt = { reference: string; items: OrderLine[] };

function readLatestReceipt(): Receipt | null {
  try {
    const raw = window.sessionStorage.getItem(receiptKey);
    const record = raw && JSON.parse(raw);
    if (
      record &&
      typeof record.reference === "string" &&
      Array.isArray(record.items) &&
      record.items.length > 0 &&
      record.items.every(
        (item: OrderLine) =>
          item &&
          typeof item.slug === "string" &&
          typeof item.title === "string" &&
          Number.isSafeInteger(item.amount) &&
          item.amount > 0,
      )
    )
      return record;
  } catch {
    // A receipt can still be displayed while the tab is open.
  }
  return null;
}

export function CatalogPreviewCheckout({ items }: { items: CartItem[] }) {
  const { remove } = useCart();
  const [receipt, setReceipt] = useState(() => (items.length ? null : readLatestReceipt()));
  const placed = useRef(false);
  const load = useCallback(
    async (signal: AbortSignal) => {
      return Promise.all(
        items.map(async ({ slug, configuration }): Promise<OrderLine> => {
          const detail = await loadProjectDetailFromDb(slug, signal);
          const selected = detail?.packages.find((item) => item.id === configuration?.packageId);
          if (!detail?.preview || !selected) throw new Error("Test package unavailable");
          return {
            slug,
            title: detail.title,
            amount: selected.pricePaise + (configuration?.deliveryFeePaise ?? 0),
          };
        }),
      );
    },
    [items],
  );
  const { state, retry } = useCatalogQuery(load);

  function placeOrder(lines: OrderLine[]) {
    if (placed.current || lines.length === 0) return;
    placed.current = true;
    const next: Receipt = { reference: `TEST-${crypto.randomUUID()}`, items: lines };
    try {
      window.sessionStorage.setItem(receiptKey, JSON.stringify(next));
    } catch {
      // Display the receipt even when browser storage is unavailable.
    }
    remove(...lines.map((item) => item.slug));
    setReceipt(next);
  }

  return (
    <Container className="py-8 text-alloy sm:py-12">
      <div className="mx-auto max-w-2xl">
        <a
          href={to("/cart")}
          className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" /> Return to cart
        </a>
        <section className="rounded-xl border border-line bg-white p-4 sm:p-7">
          {receipt && <CircleCheck aria-hidden="true" className="mb-3 size-7 text-alloy" />}
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
            {receipt ? "Test order placed" : "Test checkout"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {receipt
              ? "This receipt is stored in this browser tab. You were not charged."
              : "Review the items for your local test order. This flow never collects payment."}
          </p>
          {receipt ? (
            <>
              <p className="mt-4 text-sm font-semibold [overflow-wrap:anywhere]">
                {receipt.reference}
              </p>
              <OrderItems items={receipt.items} />
              <ButtonLink href={to("/projects")} variant="ink" className="mt-5">
                Continue browsing
              </ButtonLink>
            </>
          ) : items.length === 0 ? (
            <p className="mt-4 text-sm">Your test cart is empty.</p>
          ) : state.status === "loading" ? (
            <p role="status" className="mt-4 text-sm">
              Preparing your test order…
            </p>
          ) : state.status === "error" ? (
            <>
              <p role="alert" className="mt-4 text-sm">
                A test package could not be loaded. Check your cart or try again.
              </p>
              <Button onClick={retry} variant="outline" className="mt-4">
                Try again
              </Button>
            </>
          ) : (
            <>
              <OrderItems items={state.data} />
              <Button onClick={() => placeOrder(state.data)} variant="ink" className="mt-5">
                Place test order
              </Button>
            </>
          )}
        </section>
      </div>
    </Container>
  );
}

function OrderItems({ items }: { items: OrderLine[] }) {
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  return (
    <>
      <ul aria-label="Test order items" className="mt-5 divide-y divide-line border-y border-line">
        {items.map(({ slug, title, amount }) => (
          <li key={slug} className="flex justify-between gap-3 py-3 text-sm">
            <span className="min-w-0 [overflow-wrap:anywhere]">{title}</span>
            <span className="shrink-0 font-semibold tabular-nums">{formatExactPrice(amount)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between gap-3 text-sm font-bold">
        <span>Test total</span>
        <span>{formatExactPrice(total)}</span>
      </p>
    </>
  );
}
