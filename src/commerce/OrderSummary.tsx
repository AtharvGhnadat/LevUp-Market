import type { ReactNode } from "react";
import { formatExactPrice } from "@/lib/format";
import type { Quote } from "../../supabase/functions/_shared/commerce-types";

export function OrderSummary({
  quote,
  children,
  lines = true,
}: {
  quote: Quote | null;
  children?: ReactNode;
  lines?: boolean;
}) {
  return (
    <section
      aria-label="Order summary"
      className="min-w-0 overflow-hidden rounded-lg border border-line bg-white shadow-card"
    >
      <div className="border-l-3 border-volt bg-alloy px-4 py-4 text-mineral sm:px-5">
        <h2 className="text-base font-bold">Order summary</h2>
        {quote && (
          <p className="mt-1 text-sm text-muted-on-alloy">
            {quote.items.length} {quote.items.length === 1 ? "project" : "projects"} · INR
          </p>
        )}
      </div>
      <div className="space-y-4 px-4 py-4 sm:px-5">
        {quote && lines && (
          <ul className="divide-y divide-line" aria-label="Selected projects">
            {quote.items.map((item) => (
              <li
                key={item.projectId}
                className="flex min-w-0 justify-between gap-3 py-2 first:pt-0"
              >
                <div className="min-w-0">
                  <p className="font-semibold wrap-anywhere">{item.projectTitle}</p>
                  <p className="mt-1 text-sm text-muted">
                    {item.packageName} · {item.deliveryMethodLabel}
                  </p>
                </div>
                <span className="shrink-0 font-display text-sm font-bold tabular-nums">
                  {formatExactPrice(item.lineTotalPaise)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {quote && (
          <dl className="space-y-2 border-t border-line pt-3 text-sm">
            <Price label="Project editions" amount={quote.editionPaise} />
            {quote.requiresShipping && (
              <Price label="Hardware supplements" amount={quote.hardwarePaise} />
            )}
            {quote.requiresShipping && <Price label="Shipping" amount={quote.shippingPaise} />}
            <Price
              label={quote.taxMode === "included" ? "Tax included" : "Tax"}
              amount={quote.taxPaise}
            />
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line pt-3 font-display font-extrabold">
              <dt>Total payable</dt>
              <dd className="text-xl text-volt-text tabular-nums">
                {formatExactPrice(quote.totalPaise)}
              </dd>
            </div>
          </dl>
        )}
        {children}
      </div>
    </section>
  );
}

function Price({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold tabular-nums">{formatExactPrice(amount)}</dd>
    </div>
  );
}
