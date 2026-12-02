import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Lock,
  MessageSquare,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type {
  DeliveryMethodCode,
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
      projectId: project.id,
      imageUrl: project.primaryImageUrl,
      categoryLabel: project.categoryLabel,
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

  const hybridKitFee =
    selectedPackage?.allowedDeliveryMethods.includes("digital") &&
    selectedPackage?.allowedDeliveryMethods.includes("hybrid")
      ? (selectedPackage.deliveryFeesPaise.hybrid ?? 0)
      : null;

  const hasComparison = project.comparisonFeatures.length > 0 && project.packages.length > 0;

  const maxDeliverablesCount = useMemo(
    () => Math.max(0, ...project.packages.map((pkg) => pkg.deliverables.length)),
    [project.packages],
  );
  // Keep edition height constant on typical 1–8 item tier cards without padding stress-test spikes.
  const reservedDeliverableSlots =
    maxDeliverablesCount > 0 && maxDeliverablesCount <= 8 ? maxDeliverablesCount : 0;
  const fillerDeliverableCount = Math.max(
    0,
    reservedDeliverableSlots - (selectedPackage?.deliverables.length ?? 0),
  );

  const hasHardwareAcrossEditions = useMemo(
    () =>
      project.packages.some(
        (pkg) =>
          pkg.allowedDeliveryMethods.includes("hybrid") ||
          pkg.allowedDeliveryMethods.includes("physical_kit"),
      ),
    [project.packages],
  );
  const hasIncludedHardware = Boolean(
    selectedPackage &&
    hybridKitFee === null &&
    (selectedPackage.allowedDeliveryMethods.includes("physical_kit") ||
      selectedPackage.allowedDeliveryMethods.includes("hybrid")),
  );

  return (
    <aside
      data-testid="purchase-panel"
      aria-label="Package selection and purchase options"
      className={cn(
        "purchase-card-elevated min-w-0 rounded-2xl border border-line bg-white p-3.5 sm:px-4 sm:py-2.5 xl:px-5",
        className,
      )}
    >
      {/* 1. Unified Eyebrow & Project Title */}
      <p className="font-sans text-xs font-medium text-muted">
        {project.categoryLabel}
        <span aria-hidden="true" className="mx-1.5 text-line">
          ·
        </span>
        {project.difficultyLabel}
      </p>

      <h1
        id="package-purchase-heading"
        className="mt-0.5 font-display text-lg font-semibold leading-[1.2] tracking-[-0.02em] text-alloy sm:text-xl xl:text-[1.3125rem]"
      >
        {project.title}
      </h1>

      {/* 2. Concise Description */}
      <p className="mt-1 font-sans text-[0.8125rem] leading-[1.36] text-muted">{project.summary}</p>

      {/* 3. Pro / Elite / Ultimate Selector */}
      {project.packages.length > 0 ? (
        <>
          <div className="mt-2 border-t border-line pt-2">
            <fieldset>
              <legend className="font-sans text-xs font-semibold text-alloy">
                Select package edition
              </legend>
              <div
                role="radiogroup"
                aria-label="Package edition"
                className={cn(
                  "mt-1 grid auto-rows-fr gap-2",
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
                        "relative flex min-h-8.5 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-[border-color,background-color,box-shadow] duration-180 sm:gap-2 sm:px-3 sm:text-sm motion-reduce:transition-none",
                        checked && !unavailable
                          ? "border-volt-action bg-volt-tint/60 text-alloy shadow-[inset_0_1px_0_rgb(255_255_255_/_0.85),0_2px_6px_-2px_rgb(185_91_33_/_0.2),inset_0_0_0_1px_rgb(185_91_33_/_0.18)]"
                          : unavailable
                            ? "cursor-not-allowed border-line bg-mineral/75 text-muted opacity-65"
                            : "border-line bg-white text-alloy hover:border-alloy/40 hover:bg-mineral/30",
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
                          "pointer-events-none flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition-colors sm:h-4 sm:w-4",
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
                        <span className="block font-display wrap-anywhere">{pkg.name}</span>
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
              {/* 4. Fixed-Height Package Deliverables Column + Quick Comparison Jump */}
              <div className="mt-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-sans text-xs font-semibold text-alloy">
                    Included with {selectedPackage.name} edition
                  </p>
                  {hasComparison && (
                    <a
                      href="#compare-editions"
                      className="inline-flex shrink-0 items-center gap-1 font-sans text-xs font-medium text-volt-text hover:underline"
                    >
                      See edition comparison
                      <ArrowRight aria-hidden="true" className="h-3 w-3" strokeWidth={1.75} />
                    </a>
                  )}
                </div>
                <ul key={selectedPackage.id} className="edition-swap-fade mt-1 space-y-0.5">
                  {selectedPackage.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex min-h-4 items-start gap-2 font-sans text-xs leading-4 text-alloy"
                    >
                      <Check
                        aria-hidden="true"
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                        strokeWidth={1.85}
                      />
                      <span className="min-w-0 wrap-anywhere">{item}</span>
                    </li>
                  ))}
                  {Array.from({ length: fillerDeliverableCount }, (_, index) => (
                    <li
                      key={`spacer-${index}`}
                      aria-hidden="true"
                      className="invisible flex min-h-4 items-start gap-2 font-sans text-xs leading-4 select-none"
                    >
                      <span className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>&nbsp;</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 5. Balanced Price, Delivery Method & Fixed Fulfillment Bar */}
              <div className="mt-1.5 space-y-1.5 border-t border-line pt-1.5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div
                    key={selectedPackage.id}
                    aria-live="polite"
                    className="edition-swap-fade min-w-0 shrink-0"
                  >
                    {canPurchase ? (
                      <>
                        <span
                          data-testid="selected-package-price"
                          className="block font-display text-2xl leading-none font-semibold tracking-[-0.02em] text-alloy tabular-nums"
                        >
                          {formatExactPrice(totalPaise)}
                        </span>
                        <span className="mt-0.5 inline-flex max-w-full items-center gap-1.5 font-sans text-xs font-medium text-muted">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "h-2 w-2 shrink-0 rounded-full",
                              selectedPackage.stockStatus === "limited" ? "bg-volt" : "bg-success",
                            )}
                          />
                          <span className="truncate">
                            {deliveryFeePaise > 0
                              ? `Base ${formatExactPrice(selectedPackage.pricePaise)} + Kit ${formatExactPrice(deliveryFeePaise)}`
                              : stockLabel}
                          </span>
                        </span>
                      </>
                    ) : (
                      <p className="font-sans text-xs font-medium text-volt-text">
                        Temporarily unavailable
                      </p>
                    )}
                  </div>

                  <div className="min-w-0 sm:flex-1 sm:max-w-[18.5rem]">
                    <label htmlFor={deliverySelectId} className="sr-only">
                      Delivery method
                    </label>
                    <div className="relative min-w-0">
                      <select
                        id={deliverySelectId}
                        value={activeDeliveryCode}
                        disabled={!canPurchase || deliveryOptions.length === 0}
                        onChange={(event) =>
                          onSelectDeliveryMethod(event.target.value as DeliveryMethodCode)
                        }
                        className="min-h-[36px] w-full appearance-none rounded-lg border border-line bg-mineral/45 pr-8 pl-3 font-sans text-xs font-medium text-alloy transition-colors hover:border-alloy/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action disabled:cursor-not-allowed disabled:opacity-60"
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
                </div>

                {!canPurchase ? (
                  <p className="flex min-h-[30px] items-center rounded-lg border border-volt-action/25 bg-volt-tint/45 px-2.5 py-1 font-sans text-xs font-medium text-volt-text sm:h-[30px] sm:py-0">
                    <span className="min-w-0 sm:truncate">
                      This edition is temporarily unavailable. Select another edition or request a
                      custom build.
                    </span>
                  </p>
                ) : hasHardwareAcrossEditions ? (
                  hybridKitFee !== null ? (
                    <label className="flex min-h-[30px] cursor-pointer items-center gap-2 rounded-lg border border-line/85 bg-mineral/40 px-2.5 py-1 font-sans text-xs text-alloy transition-colors hover:border-alloy/40 sm:h-[30px] sm:py-0">
                      <input
                        type="checkbox"
                        checked={activeDeliveryCode === "hybrid"}
                        onChange={(event) =>
                          onSelectDeliveryMethod(event.target.checked ? "hybrid" : "digital")
                        }
                        className="h-4 w-4 shrink-0 rounded border-line accent-volt-action"
                      />
                      <span className="min-w-0 flex-1 sm:truncate">
                        Add optional hardware kit{" "}
                        <span className="font-medium tabular-nums">
                          ({hybridKitFee > 0 ? `+${formatExactPrice(hybridKitFee)}` : "included"})
                        </span>{" "}
                        — 3–5 business days
                      </span>
                    </label>
                  ) : hasIncludedHardware ? (
                    <p className="flex min-h-[30px] items-center gap-2 rounded-lg border border-success/25 bg-mineral/55 px-2.5 py-1 font-sans text-xs font-medium text-alloy sm:h-[30px] sm:py-0">
                      <PackageCheck
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-success"
                        strokeWidth={1.85}
                      />
                      <span className="min-w-0 flex-1 sm:truncate">
                        Pre-tested hardware kit included — ready for courier dispatch
                      </span>
                    </p>
                  ) : (
                    <p className="flex min-h-[30px] items-center gap-2 rounded-lg border border-line/80 bg-mineral/30 px-2.5 py-1 font-sans text-xs text-muted sm:h-[30px] sm:py-0">
                      <ShieldCheck
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-alloy-soft"
                        strokeWidth={1.7}
                      />
                      <span className="min-w-0 flex-1 sm:truncate">
                        Instant digital files — hardware kit optional in Elite &amp; Ultimate
                      </span>
                    </p>
                  )
                ) : null}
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

      {/* 6. Add to Cart & Request Customization */}
      <div ref={primaryActionContainerRef} className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button
          variant="primary"
          size="md"
          disabled={!canPurchase || isAdding}
          onClick={handleAddToCart}
          className="btn-shine min-h-[38px] w-full px-3"
        >
          <ShoppingCart aria-hidden="true" className="h-4 w-4" strokeWidth={1.6} />
          {isAdding ? "Adding…" : isAlreadyInCart ? "Update Cart" : "Add to Cart"}
        </Button>

        <ButtonLink
          href={customizeHref}
          variant="outline"
          size="md"
          className="min-h-[38px] w-full px-3 text-center"
        >
          <MessageSquare aria-hidden="true" className="h-4 w-4" strokeWidth={1.6} />
          Request customization
        </ButtonLink>
      </div>

      <div className="mt-1.5 flex min-h-6 flex-wrap items-center justify-center gap-x-2 gap-y-1 font-sans text-xs">
        {(addFeedback || isAlreadyInCart) && canPurchase ? (
          <div className="flex w-full items-center justify-between gap-2 rounded-md border border-success/25 bg-mineral px-2.5 py-0.5 text-alloy">
            <span className="truncate font-medium">
              {selectedPackage?.name} Edition saved ({activeDeliveryOption?.shortLabel})
            </span>
            <a
              href={to("/cart")}
              className="inline-flex shrink-0 items-center gap-1 font-sans font-semibold text-volt-text hover:underline"
            >
              View cart <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
            </a>
          </div>
        ) : (
          <p className="flex items-center justify-center gap-1.5 text-muted">
            <Lock
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-alloy-soft"
              strokeWidth={1.5}
            />
            <span>Secure checkout · Files unlocked after verified purchase</span>
          </p>
        )}
      </div>
    </aside>
  );
}

type BuyerAssuranceCardProps = {
  selectedPackage: ProjectPackageDetail | undefined;
};

export function BuyerAssuranceCard({ selectedPackage }: BuyerAssuranceCardProps) {
  const allowsDigital = Boolean(selectedPackage?.allowedDeliveryMethods.includes("digital"));
  const deliverySegments = selectedPackage
    ? selectedPackage.deliveryEstimate
        .split(" · ")
        .map((segment) => (segment === "Digital: instant" ? "Digital: Instant access" : segment))
    : [];

  return (
    <section
      data-testid="buyer-assurance"
      aria-label="Build and delivery assurances"
      className="purchase-card-elevated overflow-hidden rounded-xl border border-line bg-white"
    >
      <ul className="grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <li className="flex min-w-0 flex-col px-2.5 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-sans text-[0.6875rem] font-medium text-muted">File access</span>
            <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded bg-mineral text-alloy-soft">
              <ShieldCheck aria-hidden="true" className="h-3 w-3" strokeWidth={1.7} />
            </span>
          </div>
          <p className="mt-1 font-display text-[0.6875rem] font-semibold leading-tight tracking-[-0.015em] text-alloy xl:whitespace-nowrap">
            Protected project files
          </p>
          <p className="mt-0.5 font-sans text-[0.6875rem] leading-[1.36] tracking-[-0.015em] text-muted md:min-h-[2.8125rem]">
            Source code, schematics &amp; docs unlock after verified checkout. Custom scoping ready.
          </p>
        </li>

        <li className="flex min-w-0 flex-col px-2.5 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-sans text-[0.6875rem] font-medium text-muted">Support</span>
            <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded bg-mineral text-alloy-soft">
              <BookOpen aria-hidden="true" className="h-3 w-3" strokeWidth={1.7} />
            </span>
          </div>
          <p className="mt-1 font-display text-[0.6875rem] font-semibold leading-tight tracking-[-0.015em] text-alloy tabular-nums xl:whitespace-nowrap">
            {selectedPackage && selectedPackage.supportDays > 0
              ? `${selectedPackage.supportDays}-day implementation guidance`
              : "Setup & build documentation"}
          </p>
          <p
            key={selectedPackage?.id ?? "support-default"}
            className="edition-swap-fade mt-0.5 font-sans text-[0.6875rem] leading-[1.36] tracking-[-0.015em] text-muted tabular-nums md:min-h-[2.8125rem]"
          >
            {selectedPackage && selectedPackage.freeRevisions > 0
              ? `${selectedPackage.name} Edition includes ${selectedPackage.freeRevisions} engineering revision${selectedPackage.freeRevisions === 1 ? "" : "s"} within a ${selectedPackage.revisionWindowDays}-day setup window.`
              : "Step-by-step wiring guide, calibration steps & setup documentation."}
          </p>
        </li>

        <li className="flex min-w-0 flex-col px-2.5 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-sans text-[0.6875rem] font-medium text-muted">Delivery</span>
            <span className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded bg-mineral text-alloy-soft">
              <PackageCheck aria-hidden="true" className="h-3 w-3" strokeWidth={1.7} />
            </span>
          </div>
          <p className="mt-1 font-display text-[0.6875rem] font-semibold leading-tight tracking-[-0.015em] text-alloy xl:whitespace-nowrap">
            {allowsDigital ? "Digital deliverables" : "Hardware & digital delivery"}
          </p>
          <p
            key={selectedPackage?.id ?? "delivery-default"}
            className="edition-swap-fade mt-0.5 font-sans text-[0.6875rem] leading-[1.36] tracking-[-0.015em] text-muted md:min-h-[2.8125rem]"
          >
            {deliverySegments.length >= 2 ? (
              <>
                {deliverySegments.map((estimate) => (
                  <span key={estimate} className="block">
                    {estimate}
                  </span>
                ))}
                <span className="block">Select digital or bundled delivery</span>
              </>
            ) : (
              <>
                <span className="block">{deliverySegments[0] ?? "Instant digital access"}</span>
                <span className="block">
                  {allowsDigital
                    ? "Encrypted download after checkout"
                    : "Pre-tested hardware & digital files"}
                </span>
                <span className="block">
                  {allowsDigital
                    ? "Verified digital files included"
                    : "Tracked courier dispatch included"}
                </span>
              </>
            )}
          </p>
        </li>
      </ul>
    </section>
  );
}
