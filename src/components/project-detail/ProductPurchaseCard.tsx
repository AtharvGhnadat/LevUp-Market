import {
  ArrowRight,
  Check,
  ChevronDown,
  Headphones,
  MessageSquare,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type {
  DeliveryMethodCode,
  DeliveryMethodOption,
  ProjectDetailRecord,
  ProjectPackageDetail,
} from "@/catalog/project-detail-repository";
import { Button, ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatExactPrice } from "@/lib/format";
import { to } from "@/lib/routes";
import { useCart } from "@/state/cart";

type ProductPurchaseCardProps = {
  project: ProjectDetailRecord;
  selectedPackageId: string;
  onSelectPackage: (packageId: string) => void;
  selectedDeliveryMethod: DeliveryMethodCode;
  onSelectDeliveryMethod: (method: DeliveryMethodCode) => void;
  primaryActionContainerRef: React.RefObject<HTMLDivElement | null>;
  className?: string;
  onAddCurrentSelection?: () => void;
  isAddingExternal?: boolean;
  addFeedbackExternal?: boolean;
};

/**
 * Primary package selection and add-to-cart card.
 * Stays free of nested scrollbars so natural page scrolling flows smoothly.
 */
export function ProductPurchaseCard({
  project,
  selectedPackageId,
  onSelectPackage,
  selectedDeliveryMethod,
  onSelectDeliveryMethod,
  primaryActionContainerRef,
  className,
  onAddCurrentSelection,
  isAddingExternal,
  addFeedbackExternal,
}: ProductPurchaseCardProps) {
  const { add, items } = useCart();
  const [localAddFeedback, setLocalAddFeedback] = useState(false);
  const [localIsAdding, setLocalIsAdding] = useState(false);
  const addTimerRef = useRef<number | undefined>(undefined);
  const deliverySelectId = useId();
  const deliveryHelpId = useId();

  const selectedPackage: ProjectPackageDetail | undefined = useMemo(
    () => project.packages.find((pkg) => pkg.id === selectedPackageId) ?? project.packages[0],
    [project.packages, selectedPackageId],
  );

  const deliveryOptions = useMemo(() => {
    if (!selectedPackage) return [];
    return selectedPackage.allowedDeliveryMethods
      .map((code) => project.deliveryMethods.find((opt) => opt.code === code))
      .filter((opt): opt is NonNullable<typeof opt> => Boolean(opt));
  }, [project.deliveryMethods, selectedPackage]);

  const activeDeliveryOption =
    deliveryOptions.find((opt) => opt.code === selectedDeliveryMethod) ?? deliveryOptions[0];

  const activeDeliveryCode = activeDeliveryOption?.code ?? "digital";
  const deliveryFeePaise = selectedPackage?.deliveryFeesPaise[activeDeliveryCode] ?? 0;
  const totalPaise = (selectedPackage?.pricePaise ?? 0) + deliveryFeePaise;

  const isAlreadyInCart = items.some(
    (item) =>
      item.slug === project.slug &&
      item.configuration?.packageId === selectedPackage?.id &&
      (item.configuration?.deliveryMethod ?? "digital") === activeDeliveryCode,
  );

  const canPurchase = Boolean(selectedPackage && selectedPackage.isAvailable);
  const isAdding = isAddingExternal ?? localIsAdding;
  const addFeedback = addFeedbackExternal ?? localAddFeedback;

  useEffect(() => {
    return () => {
      if (addTimerRef.current) window.clearTimeout(addTimerRef.current);
    };
  }, []);

  function handleAddToCart() {
    if (!selectedPackage || !selectedPackage.isAvailable || isAdding) return;
    if (onAddCurrentSelection) {
      onAddCurrentSelection();
      return;
    }

    setLocalIsAdding(true);
    add(project.slug, project.title, {
      packageId: selectedPackage.id,
      packageName: selectedPackage.name,
      deliveryMethod: activeDeliveryCode,
      deliveryMethodLabel: activeDeliveryOption?.shortLabel ?? "Digital deliverables",
      deliveryEstimate: selectedPackage.deliveryEstimate,
      requiresShippingAddress: activeDeliveryOption?.requiresShippingAddress ?? false,
      packagePrice: selectedPackage.pricePaise,
      deliveryFeePaise,
      configurationTotal: totalPaise,
    });

    setLocalAddFeedback(true);
    if (addTimerRef.current) window.clearTimeout(addTimerRef.current);
    addTimerRef.current = window.setTimeout(() => {
      setLocalIsAdding(false);
    }, 350);
  }

  const customizeHref = to(
    `/custom-project?project=${encodeURIComponent(project.slug)}&type=change-quote`,
  );

  const stockLabel =
    selectedPackage?.stockStatus === "limited"
      ? "Limited stock"
      : selectedPackage?.stockStatus === "out_of_stock"
        ? "Out of stock"
        : "Available";

  return (
    <aside
      data-testid="purchase-panel"
      aria-label="Package selection and purchase options"
      className={cn(
        "min-w-0 rounded-xl border border-line bg-white p-4 shadow-card sm:p-5",
        className,
      )}
    >
      {/* 1. Compact Category · Difficulty eyebrow & Project Title */}
      <p className="font-mono text-xs font-normal text-muted">
        {project.categoryLabel}
        <span aria-hidden="true" className="mx-1.5 text-line">
          ·
        </span>
        {project.difficultyLabel}
      </p>

      <h1
        id="package-purchase-heading"
        className="mt-1 font-display text-2xl font-semibold leading-[1.2] tracking-[-0.02em] text-alloy"
      >
        {project.title}
      </h1>

      {/* 2. Concise Description */}
      <p className="mt-2 font-sans text-sm leading-relaxed text-muted">{project.summary}</p>

      {/* 3. Pro / Elite / Ultimate Selector */}
      {project.packages.length > 0 ? (
        <>
          <div className="mt-4 border-t border-line pt-4">
            <fieldset>
              <legend className="font-display text-xs font-medium text-alloy">
                Select package edition
              </legend>
              <div
                role="radiogroup"
                aria-label="Package edition"
                className={cn(
                  "mt-2 grid gap-2",
                  project.packages.length === 1
                    ? "grid-cols-1"
                    : project.packages.length === 2
                      ? "grid-cols-2"
                      : "grid-cols-3",
                )}
              >
                {project.packages.map((pkg) => {
                  const checked = pkg.id === selectedPackage?.id;
                  const unavailable = !pkg.isAvailable;
                  return (
                    <label
                      key={pkg.id}
                      className={cn(
                        "relative flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-[border-color,background-color,box-shadow,transform] duration-150 sm:gap-2 sm:px-3 sm:text-sm motion-reduce:transition-none",
                        checked && !unavailable
                          ? "border-volt bg-volt-tint/50 text-alloy shadow-xs"
                          : unavailable
                            ? "cursor-not-allowed border-line bg-mineral/75 text-muted opacity-65"
                            : "border-line bg-white text-alloy hover:border-alloy/45 hover:bg-mineral/25 active:scale-[0.98] motion-reduce:active:scale-100",
                        "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-volt-action",
                      )}
                    >
                      <input
                        type="radio"
                        name="package-edition"
                        value={pkg.name}
                        checked={checked}
                        disabled={unavailable}
                        onChange={() => onSelectPackage(pkg.id)}
                        className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border sm:h-4 sm:w-4",
                          checked && !unavailable
                            ? "border-volt-action bg-white"
                            : "border-alloy/35 bg-white",
                        )}
                      >
                        {checked && !unavailable && (
                          <span className="h-1.5 w-1.5 rounded-full bg-volt-action sm:h-2 sm:w-2" />
                        )}
                      </span>
                      <span className="pointer-events-none min-w-0 flex-1">
                        <span className="block truncate font-display">{pkg.name}</span>
                        {unavailable && (
                          <span className="block text-[0.6875rem] font-normal text-muted">
                            Unavailable
                          </span>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>

          {selectedPackage && (
            <>
              {/* 4. Selected Package Inclusions */}
              <div className="mt-4">
                <p className="font-display text-xs font-medium text-alloy">
                  Included in {selectedPackage.name}
                </p>
                <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
                  {selectedPackage.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2 font-sans text-xs text-alloy">
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center pt-0.5">
                        <Check
                          aria-hidden="true"
                          className="h-3.5 w-3.5 text-success"
                          strokeWidth={1.75}
                        />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 font-sans text-xs text-muted">
                  {selectedPackage.supportSummary}
                </p>
              </div>

              {/* 5. Delivery Method Selector */}
              <div className="mt-4 border-t border-line pt-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <label
                    htmlFor={deliverySelectId}
                    className="font-display text-xs font-medium text-alloy"
                  >
                    Delivery method
                  </label>
                  <div className="relative sm:min-w-[14.5rem] sm:flex-1 sm:max-w-[18.5rem]">
                    <select
                      id={deliverySelectId}
                      aria-describedby={deliveryHelpId}
                      value={activeDeliveryCode}
                      disabled={!canPurchase || deliveryOptions.length === 0}
                      onChange={(event) =>
                        onSelectDeliveryMethod(event.target.value as DeliveryMethodCode)
                      }
                      className="min-h-[44px] w-full appearance-none rounded-lg border border-line bg-mineral/50 pr-8 pl-3 font-sans text-xs font-medium text-alloy transition-colors hover:border-alloy/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {deliveryOptions.map((option) => {
                        const fee = selectedPackage.deliveryFeesPaise[option.code] ?? 0;
                        const feeNote = fee > 0 ? ` (+${formatExactPrice(fee)})` : "";
                        return (
                          <option key={option.code} value={option.code}>
                            {option.label}
                            {feeNote}
                          </option>
                        );
                      })}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-muted"
                      strokeWidth={1.5}
                    />
                  </div>
                </div>
                <p id={deliveryHelpId} className="mt-1.5 font-sans text-xs text-muted">
                  {activeDeliveryOption?.shortLabel}: {selectedPackage.deliveryEstimate}
                </p>
              </div>

              {/* 6. Price & Availability */}
              <div aria-live="polite" className="mt-4 border-t border-line pt-4">
                {canPurchase ? (
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <div className="flex items-baseline gap-2">
                      <span
                        data-testid="selected-package-price"
                        className="font-display text-2xl font-semibold tracking-[-0.02em] text-alloy tabular-nums"
                      >
                        {formatExactPrice(totalPaise)}
                      </span>
                      <span className="font-sans text-xs font-medium text-muted">
                        {selectedPackage.name} Edition
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-alloy">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-2 w-2 rounded-full",
                          selectedPackage.stockStatus === "limited" ? "bg-volt" : "bg-success",
                        )}
                      />
                      {deliveryFeePaise > 0
                        ? `Base ${formatExactPrice(selectedPackage.pricePaise)} + Kit ${formatExactPrice(deliveryFeePaise)}`
                        : stockLabel}
                    </span>
                  </div>
                ) : (
                  <p className="font-sans text-xs font-medium text-volt-text">
                    This edition is temporarily unavailable. Select another edition or request a
                    custom build
                  </p>
                )}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="mt-4 rounded-lg border border-line bg-mineral/60 p-4 text-xs text-muted">
          Packages are currently unpublished for this project. Use Request customization to discuss
          a custom build.
        </div>
      )}

      {/* 7. Add to Cart & Request Customization */}
      <div
        ref={primaryActionContainerRef}
        className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"
      >
        <Button
          variant="primary"
          size="md"
          disabled={!canPurchase || isAdding}
          onClick={handleAddToCart}
          className="min-h-[44px] w-full"
        >
          <ShoppingCart aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          {isAdding ? "Adding…" : isAlreadyInCart ? "Update Cart" : "Add to Cart"}
        </Button>

        <ButtonLink
          href={customizeHref}
          variant="outline"
          size="md"
          className="min-h-[44px] w-full"
        >
          <MessageSquare aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          Request customization
        </ButtonLink>
      </div>

      {(addFeedback || isAlreadyInCart) && canPurchase && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-success/25 bg-mineral px-3 py-2 text-xs">
          <span className="font-medium text-alloy">
            {selectedPackage?.name} Edition saved to cart ({activeDeliveryOption?.shortLabel})
          </span>
          <a
            href={to("/cart")}
            className="inline-flex items-center gap-1 font-display font-medium text-volt-text hover:underline"
          >
            View cart <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
          </a>
        </div>
      )}
    </aside>
  );
}

type BuyerAssuranceCardProps = {
  project: ProjectDetailRecord;
  selectedPackage: ProjectPackageDetail | undefined;
  activeDeliveryOption: DeliveryMethodOption | undefined;
};

/**
 * Grounded purchase assurances backed strictly by project and package attributes.
 * Positioned beneath the hero package card so the left gallery remains sticky while reading.
 */
export function BuyerAssuranceCard({
  project,
  selectedPackage,
  activeDeliveryOption,
}: BuyerAssuranceCardProps) {
  return (
    <section
      data-testid="buyer-assurance"
      aria-label="Build and delivery assurances"
      className="rounded-xl border border-line bg-white/90 px-4 py-3 shadow-xs sm:px-5"
    >
      <ul className="divide-y divide-line">
        <li className="flex items-start gap-3 py-3 first:pt-1">
          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center text-alloy-soft">
            <ShieldCheck aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
          </span>
          <div className="min-w-0">
            <p className="font-display text-xs font-medium text-alloy">
              Entitlement-locked engineering files
            </p>
            <p className="mt-0.5 font-sans text-xs leading-relaxed text-muted">
              Signed source repositories and schematics unlock after checkout verification.{" "}
              {project.customizable
                ? "Custom scope modifications remain available prior to order."
                : ""}
            </p>
          </div>
        </li>

        {selectedPackage && (
          <li className="flex items-start gap-3 py-3">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center text-alloy-soft">
              <Headphones aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <p className="font-display text-xs font-medium text-alloy tabular-nums">
                {selectedPackage.supportDays}-day implementation guidance
              </p>
              <p className="mt-0.5 font-sans text-xs leading-relaxed text-muted tabular-nums">
                Includes {selectedPackage.freeRevisions} engineering revision
                {selectedPackage.freeRevisions === 1 ? "" : "s"} within a{" "}
                {selectedPackage.revisionWindowDays}-day setup window for {selectedPackage.name}{" "}
                Edition.
              </p>
            </div>
          </li>
        )}

        {selectedPackage && (
          <li className="flex items-start gap-3 py-3 last:pb-1">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center text-alloy-soft">
              <PackageCheck aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <p className="font-display text-xs font-medium text-alloy">
                {activeDeliveryOption?.shortLabel ?? "Verified fulfillment"}
              </p>
              <p className="mt-0.5 font-sans text-xs leading-relaxed text-muted">
                {selectedPackage.deliveryEstimate}
              </p>
            </div>
          </li>
        )}
      </ul>
    </section>
  );
}
