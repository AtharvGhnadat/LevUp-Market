import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2, Clock, Download, PackageCheck } from "lucide-react";
import { useAuth } from "@/auth/auth-context";
import { authEntry } from "@/auth/auth-navigation";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { cartSelection, checkoutOrderPath, checkoutReturnPath } from "@/commerce/cart-selection";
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
    detail: "Cashfree confirmed your payment. Your order details and receipt are ready.",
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

export function HardwareStatus({ fulfillment }: { fulfillment: Fulfillment }) {
  const label = {
    awaiting_dispatch: "Awaiting dispatch",
    dispatched: "Dispatched",
    delivered: "Delivered",
    cancelled: "Cancelled",
  }[fulfillment.status];
  return (
    <section className="rounded-lg border border-line bg-white p-4 text-sm">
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
  return (
    <div className="bg-mineral py-8 sm:py-12">
      <Container className="max-w-5xl">
        {!orderPattern.test(orderId) ? (
          <section className="rounded-lg border border-line bg-white p-5">
            <h1 className="text-2xl font-bold">Find your order</h1>
            <p className="mt-2 text-muted">
              This payment link has no valid order reference. Open your orders to check your
              purchase.
            </p>
            <ButtonLink className="mt-4" href={to("/dashboard/orders")}>
              View orders
            </ButtonLink>
          </section>
        ) : state.status === "signed-in" ? (
          <PaymentResult key={state.user.id + orderId} orderId={orderId} />
        ) : (
          <section className="rounded-lg border border-line bg-white p-5">
            <h1 className="text-2xl font-bold">Check payment status</h1>
            {state.status === "loading" ? (
              <p className="mt-2 text-muted" role="status">
                Checking your account…
              </p>
            ) : (
              <>
                <p className="mt-2 text-muted">Sign in to the account that placed the order.</p>
                <ButtonLink
                  className="mt-4"
                  href={authEntry("/login", checkoutReturnPath(orderId))}
                >
                  Sign in to view order
                </ButtonLink>
              </>
            )}
          </section>
        )}
      </Container>
    </div>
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
  const Icon = error ? AlertCircle : state === "paid" ? CheckCircle2 : Clock;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <section className="min-w-0 rounded-lg border border-line bg-white p-5 sm:p-6">
          <div role="status" aria-live="polite" aria-busy={checking}>
            <Icon
              className={
                "mb-3 size-8 " + (state === "paid" && !error ? "text-success" : "text-volt-text")
              }
              aria-hidden="true"
            />
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
            <p className="mt-2 text-muted">{details}</p>
            <p className="mt-3 text-sm text-muted wrap-anywhere">
              Order <span className="font-mono text-alloy">{orderId}</span>
            </p>
            {payment?.mode === "sandbox" && (
              <p className="mt-2 text-sm font-semibold text-volt-text">Cashfree sandbox order</p>
            )}
          </div>
          {resumeError && (
            <p role="alert" className="mt-3 rounded-md bg-volt-tint p-3 text-sm text-volt-text">
              {resumeError}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink
              href={to(checkoutOrderPath(orderId))}
              variant={state === "paid" ? "primary" : "outline"}
            >
              View order <ArrowRight className="size-4" aria-hidden="true" />
            </ButtonLink>
            {state === "paid" && !error && payment?.hasReceipt && (
              <ReceiptButton orderId={orderId} />
            )}
            {state !== "paid" && (
              <Button variant="outline" onClick={checkAgain} disabled={checking || resuming}>
                {checking ? "Checking…" : "Check status"}
              </Button>
            )}
            {!error && info?.resume && payment?.canResume && (
              <Button
                className="h-auto min-h-11 whitespace-normal"
                disabled={checking || resuming}
                onClick={() => void resume()}
              >
                {resuming ? "Opening Cashfree…" : info.resume}
              </Button>
            )}
          </div>
          {state === "paid" &&
            payment?.quote.items.some((line) => line.deliveryMethod !== "physical_kit") && (
              <a
                href={to("/dashboard/projects")}
                className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-volt-text hover:underline"
              >
                <Download className="size-4" aria-hidden="true" /> Go to purchased projects
              </a>
            )}
          {error && (
            <a
              href={to("/resources/support?" + new URLSearchParams({ order: orderId }))}
              className="mt-3 inline-flex min-h-11 items-center font-semibold text-volt-text hover:underline"
            >
              Contact support
            </a>
          )}
        </section>
        {payment?.fulfillment && <HardwareStatus fulfillment={payment.fulfillment} />}
      </div>
      {payment && <OrderSummary quote={payment.quote} />}
    </div>
  );
}
