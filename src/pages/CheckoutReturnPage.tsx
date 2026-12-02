import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Ban,
  Check,
  Clock,
  Download,
  Hourglass,
  PackageCheck,
  RotateCcw,
} from "lucide-react";
import { useAuth } from "@/auth/auth-context";
import { authEntry } from "@/auth/auth-navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { LogoMark } from "@/components/brand/Logo";
import { cartSelection, checkoutOrderPath, checkoutReturnPath } from "@/commerce/cart-selection";
import { CheckoutLayout } from "@/commerce/CheckoutLayout";
import { OrderSummary } from "@/commerce/OrderSummary";
import {
  CheckoutError,
  downloadReceipt,
  openCashfree,
  paymentStatus,
  resumeCheckout,
} from "@/lib/cashfree";
import { to } from "@/lib/routes";
import { useCart } from "@/state/cart";
import {
  orderPattern,
  type Fulfillment,
  type OrderPayment,
  type PaymentState,
} from "../../supabase/functions/_shared/commerce-types";

const copy: Record<PaymentState, { title: string; detail: string; resume?: string }> = {
  created: {
    title: "Order saved",
    detail: "Your order is ready. Continue to Cashfree to pay for it.",
    resume: "Continue to Cashfree",
  },
  processing: {
    title: "Checking payment",
    detail:
      "If you completed payment, check the status before trying again. You can reopen your existing payment session if you did not pay.",
    resume: "Reopen Cashfree",
  },
  pending: {
    title: "Payment pending",
    detail:
      "Cashfree is still confirming the transaction. Check again shortly. Your order stays in your account.",
  },
  paid: {
    title: "Order confirmed",
    detail: "Cashfree verified the payment for this order.",
  },
  failed: {
    title: "Payment failed",
    detail:
      "Cashfree did not confirm payment for this attempt. You can safely retry on the same order.",
    resume: "Retry payment",
  },
  cancelled: {
    title: "Payment cancelled",
    detail: "This payment attempt was cancelled. Check your order before opening Cashfree again.",
    resume: "Return to Cashfree",
  },
  expired: {
    title: "Payment session expired",
    detail:
      "A new payment session can be opened for the existing order if its price and availability still match.",
    resume: "Start a new payment session",
  },
  refunded: {
    title: "Order refunded",
    detail: "See your order for its current status. Contact support if you need help.",
  },
};

export function HardwareStatus({
  fulfillment,
  compact = false,
}: {
  fulfillment: Fulfillment;
  compact?: boolean;
}) {
  const label = {
    awaiting_dispatch: "Awaiting dispatch",
    dispatched: "Dispatched",
    delivered: "Delivered",
    cancelled: "Cancelled",
  }[fulfillment.status];
  return (
    <section className={compact ? "text-sm" : "rounded-lg border border-line bg-white p-4 text-sm"}>
      <h2 className="flex items-center gap-2 text-base font-bold">
        <PackageCheck className="size-5 text-volt-text" aria-hidden="true" /> Hardware delivery
      </h2>
      <p className="mt-2 font-semibold">{label}</p>
      {fulfillment.tracking_reference && (
        <p className="mt-1 text-muted wrap-anywhere">
          Tracking reference {fulfillment.tracking_reference}
        </p>
      )}
      {fulfillment.dispatched_at && (
        <p className="mt-1 text-muted">
          Dispatched{" "}
          {new Intl.DateTimeFormat("en-IN", {
            dateStyle: "medium",
            timeZone: "Asia/Kolkata",
          }).format(new Date(fulfillment.dispatched_at))}
        </p>
      )}
    </section>
  );
}

export function ReceiptButton({ orderId }: { orderId: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function download() {
    setPending(true);
    setError(false);
    try {
      await downloadReceipt(orderId);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <Button
        className="min-h-11"
        variant="outline"
        disabled={pending}
        onClick={() => void download()}
      >
        <Download className="size-4" aria-hidden="true" />{" "}
        {pending ? "Preparing receipt…" : "Download receipt"}
      </Button>
      {error && (
        <p className="mt-2 text-sm text-red-800" role="alert">
          The receipt could not be downloaded. Try again.
        </p>
      )}
    </div>
  );
}

export function CheckoutReturnPage() {
  const orderId = new URLSearchParams(window.location.search).get("order") ?? "";
  const { state } = useAuth();
  return !orderPattern.test(orderId) ? (
    <CheckoutLayout step="Payment" title="Find your order">
      <section className="rounded-lg border border-line bg-white p-5">
        <p className="mt-2 text-muted">
          This payment link has no valid order reference. Open your orders to check your purchase.
        </p>
        <ButtonLink className="mt-4" href={to("/dashboard/orders")}>
          View orders
        </ButtonLink>
      </section>
    </CheckoutLayout>
  ) : state.status === "signed-in" ? (
    <PaymentResult key={state.user.id + orderId} orderId={orderId} />
  ) : (
    <CheckoutLayout step="Payment" title="Check payment status">
      <section className="rounded-lg border border-line bg-white p-5">
        {state.status === "loading" ? (
          <p className="mt-2 text-muted" role="status">
            Checking your account…
          </p>
        ) : (
          <>
            <p className="mt-2 text-muted">Sign in to the account that placed the order.</p>
            <ButtonLink className="mt-4" href={authEntry("/login", checkoutReturnPath(orderId))}>
              Sign in to view order
            </ButtonLink>
          </>
        )}
      </section>
    </CheckoutLayout>
  );
}

function PaymentResult({ orderId }: { orderId: string }) {
  const [payment, setPayment] = useState<OrderPayment>();
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [checking, setChecking] = useState(true);
  const [resuming, setResuming] = useState(false);
  const [resumeError, setResumeError] = useState("");
  const paidRemoved = useRef(false);
  const { items, remove } = useCart();
  const [images] = useState(
    () => new Map(items.map((item) => [item.slug, item.configuration?.imageUrl])),
  );

  useEffect(() => {
    const controller = new AbortController();
    void paymentStatus(orderId, controller.signal).then(
      (result) => {
        if (controller.signal.aborted) return;
        setPayment(result);
        setChecking(false);
      },
      (failure: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          failure instanceof CheckoutError ? failure.message : "We could not verify your payment.",
        );
        setChecking(false);
      },
    );
    return () => controller.abort();
  }, [orderId, refresh]);

  useEffect(() => {
    if (payment?.state !== "paid" || paidRemoved.current) return;
    paidRemoved.current = true;
    const purchased = items.filter((item) => {
      const selected = cartSelection(item);
      return (
        selected &&
        payment.quote.items.some(
          (line) =>
            line.projectSlug === selected.projectSlug &&
            line.packageId === selected.packageId &&
            line.deliveryMethod === selected.deliveryMethod,
        )
      );
    });
    if (purchased.length) remove(...purchased.map((item) => item.slug));
  }, [items, payment, remove]);

  function checkAgain() {
    setChecking(true);
    setError("");
    setResumeError("");
    setRefresh((count) => count + 1);
  }
  async function resume() {
    setResuming(true);
    setResumeError("");
    try {
      await openCashfree(await resumeCheckout(orderId));
      checkAgain();
    } catch (failure) {
      setResumeError(
        failure instanceof CheckoutError
          ? failure.message
          : "Cashfree could not reopen. Check the payment status and try again.",
      );
    } finally {
      setResuming(false);
    }
  }

  const state = payment?.state;
  const info = state ? copy[state] : null;
  const title = error ? "Payment verification unavailable" : (info?.title ?? "Checking payment");
  const details =
    error || info?.detail || "We’re checking the latest status with your payment provider.";
  const paid = !error && state === "paid";
  const hardware = payment?.quote.requiresShipping;
  const digital = payment?.quote.items.some((line) => line.deliveryMethod !== "physical_kit");
  const access = paid && payment?.hasDigitalAccess === true;
  const paymentDate = paid && payment?.paidAt ? new Date(payment.paidAt) : null;
  const Icon =
    error || state === "failed"
      ? AlertCircle
      : state === "cancelled"
        ? Ban
        : state === "expired"
          ? Hourglass
          : state === "refunded"
            ? RotateCcw
            : Clock;
  const statusColor =
    error || state === "failed"
      ? "bg-red-50 text-red-800"
      : state === "cancelled" || state === "refunded"
        ? "bg-mineral-deep text-alloy"
        : "bg-volt-tint text-volt-text";
  const orderPath = to(checkoutOrderPath(orderId));
  return (
    <CheckoutLayout step={paid ? "Confirmation" : "Payment"}>
      <div className="mx-auto max-w-4xl">
        <header className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-4 border-b border-alloy/15 py-5 sm:gap-x-5 sm:py-8">
          {paid ? (
            <span
              className="commerce-confirmation-mark relative grid size-12 place-items-center rounded-md border border-alloy/15 bg-white sm:size-16"
              aria-hidden
            >
              <LogoMark className="size-8 sm:size-10" />
              <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-sm bg-alloy text-white ring-2 ring-mineral">
                <Check className="size-3.5" strokeWidth={2.5} />
              </span>
            </span>
          ) : (
            <span
              className={`grid size-12 place-items-center rounded-md sm:size-16 ${statusColor}`}
              aria-hidden
            >
              <Icon className="size-5 sm:size-6" />
            </span>
          )}
          <div className={paid ? "commerce-confirmation-heading min-w-0" : "min-w-0"}>
            <div role="status" aria-live="polite" aria-atomic="true">
              {paid && <p className="mb-1 text-sm font-bold text-success">Payment verified</p>}
              <h1 className="text-[clamp(1.5rem,4vw,2.7rem)] leading-tight font-extrabold tracking-tight">
                {title}
              </h1>
              <p className="mt-1 max-w-[55ch] text-sm text-muted sm:text-base">{details}</p>
              {state && checking && (
                <p className="mt-1 text-sm text-muted">Checking for an update…</p>
              )}
            </div>
            {payment?.mode === "sandbox" && (
              <p className="mt-2 w-fit rounded-sm border border-volt/35 bg-volt-tint px-2 py-1 text-xs font-bold text-volt-text">
                Cashfree sandbox order · Test payment
              </p>
            )}
          </div>
          <dl className="col-span-2 flex min-w-0 flex-wrap gap-x-7 gap-y-2 text-sm sm:col-start-2">
            <div className="min-w-0">
              <dt className="text-xs font-semibold text-muted">
                {payment ? "Order reference" : "Reference to check"}
              </dt>
              <dd className="mt-0.5 font-mono text-xs wrap-anywhere sm:text-sm">{orderId}</dd>
            </div>
            {paymentDate && Number.isFinite(paymentDate.valueOf()) && (
              <div>
                <dt className="text-xs font-semibold text-muted">Payment date</dt>
                <dd className="mt-0.5 font-semibold">
                  <time dateTime={paymentDate.toISOString()}>
                    {new Intl.DateTimeFormat("en-IN", {
                      dateStyle: "medium",
                      timeZone: "Asia/Kolkata",
                    }).format(paymentDate)}
                  </time>
                </dd>
              </div>
            )}
          </dl>
        </header>
        {!paid && (
          <section
            className="mt-4 space-y-3 rounded-lg border border-line bg-white p-3 sm:p-4"
            aria-label="Payment actions"
          >
            {resumeError && (
              <p role="alert" className="text-sm text-red-800">
                {resumeError}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {!error && info?.resume && payment?.canResume && (
                <Button
                  className="h-auto min-h-11 whitespace-normal"
                  disabled={checking || resuming}
                  onClick={() => void resume()}
                >
                  {resuming ? "Opening Cashfree…" : info.resume}
                </Button>
              )}
              {state !== "refunded" && (
                <Button variant="outline" onClick={checkAgain} disabled={checking || resuming}>
                  {checking ? "Checking…" : "Check status"}
                </Button>
              )}
              <ButtonLink
                href={orderPath}
                variant={state === "refunded" ? "primary" : "ghost"}
                data-app-navigation
              >
                View order <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
              {error && (
                <a
                  href={to("/resources/support?" + new URLSearchParams({ order: orderId }))}
                  className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-volt-text hover:underline"
                >
                  Contact support
                </a>
              )}
            </div>
          </section>
        )}
        {payment && !error && (
          <div className={"mt-4 sm:mt-5 " + (paid ? "commerce-confirmation-items" : "")}>
            <OrderSummary
              quote={payment.quote}
              paid={paid}
              totalLabel={paid ? "Total paid" : "Order amount"}
              images={images}
            />
          </div>
        )}
        {paid && (
          <section
            aria-label="After purchase"
            className="commerce-confirmation-items mt-4 min-w-0 border-b border-alloy/15 py-3 sm:mt-5"
          >
            <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
              {payment?.fulfillment && <HardwareStatus fulfillment={payment.fulfillment} compact />}
              {hardware && !payment?.fulfillment && (
                <div className="text-sm">
                  <h2 className="font-bold">Hardware delivery</h2>
                  <p className="mt-1 text-muted">Check your order for delivery updates.</p>
                </div>
              )}
              {digital && (
                <div className="min-w-0 text-sm">
                  <h2 className="flex items-center gap-2 text-base font-bold">
                    <Download className="size-4 shrink-0 text-volt-text" aria-hidden /> Project
                    files
                  </h2>
                  <p className="mt-1 text-muted">
                    {access
                      ? "Your assigned files are available in My Projects."
                      : "File access is pending. Check your order for updates."}
                  </p>
                </div>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-start gap-2">
              {access && !hardware && (
                <ButtonLink
                  href={to("/dashboard/projects")}
                  className="h-auto min-h-11 whitespace-normal"
                  data-app-navigation
                >
                  Access Purchased Project <ArrowRight className="size-4 shrink-0" aria-hidden />
                </ButtonLink>
              )}
              <ButtonLink
                href={orderPath}
                variant={access && !hardware ? "outline" : "primary"}
                data-app-navigation
              >
                View order <ArrowRight className="size-4" aria-hidden />
              </ButtonLink>
              {access && hardware && (
                <ButtonLink href={to("/dashboard/projects")} variant="outline" data-app-navigation>
                  Access project files
                </ButtonLink>
              )}
              {payment?.hasReceipt && <ReceiptButton orderId={orderId} />}
            </div>
          </section>
        )}
      </div>
    </CheckoutLayout>
  );
}
