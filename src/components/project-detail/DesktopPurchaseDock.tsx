import { ArrowRight, ArrowUp, Cpu, ShieldCheck, ShoppingCart } from "lucide-react";
import { useId } from "react";
import type {
  DeliveryMethodCode,
  ProjectDetailRecord,
  ProjectPackageDetail,
} from "@/catalog/project-detail-repository";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatExactPrice } from "@/lib/format";
import { unsplash } from "@/lib/image";
import { to } from "@/lib/routes";

type DesktopPurchaseDockProps = {
  project: ProjectDetailRecord;
  selectedPackage: ProjectPackageDetail | undefined;
  selectedDeliveryMethod: DeliveryMethodCode;
  onSelectPackage: (packageId: string) => void;
  onSelectDeliveryMethod: (method: DeliveryMethodCode) => void;
  isHeroPassed: boolean;
  isAdding: boolean;
  isAlreadyInCart: boolean;
  addFeedback: boolean;
  onAddToCart: () => void;
  onScrollToHero: () => void;
};

/**
 * Sticky left-hand companion rail inside the product information band.
 * Shows factual configuration metrics while the top purchase card is on screen,
 * then transitions into an interactive purchase dock once the hero CTA scrolls past.
 */
export function DesktopPurchaseDock({
  project,
  selectedPackage,
  selectedDeliveryMethod,
  onSelectPackage,
  onSelectDeliveryMethod,
  isHeroPassed,
  isAdding,
  isAlreadyInCart,
  addFeedback,
  onAddToCart,
  onScrollToHero,
}: DesktopPurchaseDockProps) {
  const selectId = useId();
  const primaryMedia = project.media[0];
  const thumbSrc =
    primaryMedia?.imageUrl ??
    (primaryMedia?.imageId
      ? unsplash(primaryMedia.imageId, 240)
      : project.imageId
        ? unsplash(project.imageId, 240)
        : undefined);

  const deliveryOptions = selectedPackage
    ? selectedPackage.allowedDeliveryMethods
        .map((code) => project.deliveryMethods.find((opt) => opt.code === code))
        .filter((opt): opt is NonNullable<typeof opt> => Boolean(opt))
    : [];

  const activeDeliveryOption =
    deliveryOptions.find((opt) => opt.code === selectedDeliveryMethod) ?? deliveryOptions[0];
  const activeDeliveryCode = activeDeliveryOption?.code ?? "digital";
  const deliveryFeePaise = selectedPackage?.deliveryFeesPaise[activeDeliveryCode] ?? 0;
  const totalPaise = (selectedPackage?.pricePaise ?? 0) + deliveryFeePaise;
  const canPurchase = Boolean(selectedPackage && selectedPackage.isAvailable);

  const customizeHref = to(
    `/custom-project?project=${encodeURIComponent(project.slug)}&type=change-quote`,
  );

  const topSpec = project.technicalSpecs[0];

  return (
    <aside
      data-testid="details-sticky-rail"
      data-dock-mode={isHeroPassed ? "purchase" : "summary"}
      aria-label="Project purchase summary"
      className="hidden rounded-xl border border-line bg-white p-5 shadow-xs lg:sticky lg:top-[calc(var(--detail-header-height,4.5rem)+var(--detail-nav-height,3rem)+1.25rem)] lg:block"
    >
      <div className="flex items-start gap-3">
        <div className="aspect-[4/3] w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-mineral">
          {thumbSrc ? (
            <img
              src={thumbSrc}
              alt=""
              width={96}
              height={72}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-alloy text-volt">
              <Cpu aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs text-muted">
            {project.categoryLabel} · {project.difficultyLabel}
          </p>
          <p className="mt-0.5 line-clamp-2 font-display text-sm font-semibold leading-snug text-alloy">
            {project.title}
          </p>
        </div>
      </div>

      {!isHeroPassed ? (
        <div key="summary-dock" className="mt-4 space-y-3 border-t border-line pt-4">
          <dl className="divide-y divide-line text-xs">
            {selectedPackage && (
              <div className="flex items-baseline justify-between gap-2 py-2">
                <dt className="text-muted">Selected edition</dt>
                <dd className="font-display font-medium text-alloy">{selectedPackage.name}</dd>
              </div>
            )}
            {topSpec && (
              <div className="flex items-baseline justify-between gap-2 py-2">
                <dt className="shrink-0 text-muted">{topSpec.label}</dt>
                <dd className="truncate text-right font-medium text-alloy">{topSpec.value}</dd>
              </div>
            )}
            {selectedPackage && (
              <div className="flex items-baseline justify-between gap-2 py-2">
                <dt className="text-muted">Guidance window</dt>
                <dd className="font-medium text-alloy tabular-nums">
                  {selectedPackage.supportDays} days · {selectedPackage.freeRevisions} revisions
                </dd>
              </div>
            )}
          </dl>

          <button
            type="button"
            onClick={onScrollToHero}
            className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-mineral/50 px-3 font-sans text-xs font-medium text-alloy transition-colors duration-150 hover:bg-mineral focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
          >
            <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
            Back to package options
          </button>
        </div>
      ) : (
        <div
          key="purchase-dock"
          className="dock-mode-enter mt-4 space-y-3 border-t border-line pt-4"
        >
          {project.packages.length > 0 && selectedPackage && (
            <>
              <div
                aria-label="Quick edition switch"
                className={cn(
                  "grid gap-1.5",
                  project.packages.length === 1
                    ? "grid-cols-1"
                    : project.packages.length === 2
                      ? "grid-cols-2"
                      : "grid-cols-3",
                )}
              >
                {project.packages.map((pkg) => {
                  const selected = pkg.id === selectedPackage.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      disabled={!pkg.isAvailable}
                      aria-pressed={selected}
                      onClick={() => onSelectPackage(pkg.id)}
                      className={cn(
                        "min-h-[36px] rounded-lg border px-2 py-1.5 font-display text-xs font-medium transition-[border-color,background-color,transform] duration-150 active:scale-[0.98] motion-reduce:transition-none",
                        selected && pkg.isAvailable
                          ? "border-volt bg-volt-tint/60 text-alloy"
                          : !pkg.isAvailable
                            ? "cursor-not-allowed border-line bg-mineral text-muted opacity-60"
                            : "border-line bg-white text-alloy hover:border-alloy/45 hover:bg-mineral/30",
                      )}
                    >
                      {pkg.name}
                    </button>
                  );
                })}
              </div>

              {deliveryOptions.length > 0 && (
                <div>
                  <label htmlFor={selectId} className="sr-only">
                    Quick delivery method
                  </label>
                  <select
                    id={selectId}
                    value={activeDeliveryCode}
                    disabled={!canPurchase}
                    onChange={(event) =>
                      onSelectDeliveryMethod(event.target.value as DeliveryMethodCode)
                    }
                    className="min-h-[40px] w-full rounded-lg border border-line bg-mineral/40 px-3 font-sans text-xs font-medium text-alloy transition-colors hover:border-alloy/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
                  >
                    {deliveryOptions.map((option) => {
                      const fee = selectedPackage.deliveryFeesPaise[option.code] ?? 0;
                      const feeNote = fee > 0 ? ` (+${formatExactPrice(fee)})` : "";
                      return (
                        <option key={option.code} value={option.code}>
                          {option.shortLabel}
                          {feeNote}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-xl font-semibold text-alloy tabular-nums">
                    {formatExactPrice(totalPaise)}
                  </span>
                  <span className="font-sans text-xs text-muted">{selectedPackage.name}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 font-sans text-xs text-alloy">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-2 w-2 rounded-full",
                      selectedPackage.stockStatus === "limited" ? "bg-volt" : "bg-success",
                    )}
                  />
                  {selectedPackage.stockStatus === "limited"
                    ? "Limited stock"
                    : selectedPackage.isAvailable
                      ? "Available"
                      : "Unavailable"}
                </span>
              </div>
            </>
          )}

          <Button
            variant="primary"
            size="md"
            disabled={!canPurchase || isAdding}
            onClick={onAddToCart}
            className="min-h-[44px] w-full"
          >
            <ShoppingCart aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
            {isAdding ? "Adding…" : isAlreadyInCart ? "Update Cart" : "Add to Cart"}
          </Button>

          {(addFeedback || isAlreadyInCart) && canPurchase && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-success/25 bg-mineral px-3 py-2 text-xs">
              <span className="font-medium text-alloy">Saved to cart</span>
              <a
                href={to("/cart")}
                className="inline-flex items-center gap-1 font-display font-medium text-volt-text hover:underline"
              >
                View cart{" "}
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
              </a>
            </div>
          )}

          <div className="space-y-1.5 border-t border-line pt-3 text-xs text-muted">
            {selectedPackage && (
              <p className="flex items-center gap-2">
                <ShieldCheck
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-success"
                  strokeWidth={1.5}
                />
                <span>
                  {selectedPackage.supportDays}-day support · {selectedPackage.freeRevisions}{" "}
                  included revisions
                </span>
              </p>
            )}
            {project.customizable && (
              <a
                href={customizeHref}
                className="inline-flex items-center gap-1 font-sans text-xs font-medium text-volt-text hover:underline"
              >
                Request engineering customization{" "}
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
              </a>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
