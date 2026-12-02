import type { ReactNode } from "react";
import { formatExactPrice } from "@/lib/format";
import { ConfigurationLabel, ProjectThumbnail } from "./CheckoutLayout";
import type { Quote } from "../../supabase/functions/_shared/commerce-types";

export function OrderSummary({
  quote,
  children,
  lines = true,
  paid = false,
  totalLabel = paid ? "Total paid" : "Total payable",
  images,
}: {
  quote: Quote | null;
  children?: ReactNode;
  lines?: boolean;
  paid?: boolean;
  totalLabel?: string;
  images?: ReadonlyMap<string, string | undefined>;
}) {
  return (
    <section
      aria-label="Order summary"
      className="min-w-0 rounded-lg border border-alloy/15 bg-white"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-line px-4 py-3 sm:px-5">
        <h2 className="text-base font-extrabold">
          {paid ? "Purchased projects" : "Order summary"}
        </h2>
        {quote && <span className="text-xs font-medium text-muted">INR</span>}
      </div>
      <div className="space-y-4 px-4 py-4 sm:px-5">
        {quote && lines && (
          <ul className="divide-y divide-line" aria-label="Selected projects">
            {quote.items.map((item) => (
              <li
                key={item.projectId}
                className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] gap-2 py-3 first:pt-0 sm:gap-3"
              >
                <ProjectThumbnail
                  className="w-10 self-start"
                  imageUrl={images?.get(item.projectSlug)}
                />
                <div className="min-w-0">
                  <p className="text-sm leading-snug font-semibold wrap-anywhere sm:text-base">
                    {item.projectTitle}
                  </p>
                  <ConfigurationLabel
                    edition={item.packageName}
                    delivery={item.deliveryMethodLabel}
                  />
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
              <dt>{totalLabel}</dt>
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
