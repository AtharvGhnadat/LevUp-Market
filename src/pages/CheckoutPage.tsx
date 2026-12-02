import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Box, Check, Download, ShieldCheck } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { useAuth } from "@/auth/auth-context";
import { authEntry } from "@/auth/auth-navigation";
import { isLocalCatalogEnabled } from "@/catalog/catalog-repository";
import { isPreviewProjectSlug } from "@/catalog/catalog-state";
import { cartSelections, checkoutReturnPath } from "@/commerce/cart-selection";
import { CheckoutAddress, checkoutInput, emptyAddress } from "@/commerce/CheckoutAddress";
import { CheckoutLayout } from "@/commerce/CheckoutLayout";
import { OrderSummary } from "@/commerce/OrderSummary";
import { useCommerceQuote } from "@/commerce/use-commerce-quote";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CheckoutError, openCashfree, startCheckout } from "@/lib/cashfree";
import { formatExactPrice } from "@/lib/format";
import { pushAppLocation, to } from "@/lib/routes";
import { useCart, type CartItem } from "@/state/cart";
import { loadAddresses, loadProfile, saveAddress } from "@/workspace/repository";
import type { Address } from "@/workspace/model";
import { CatalogPreviewCheckout } from "./CatalogPreviewCheckout";
import { pinPattern } from "../../supabase/functions/_shared/commerce-types";

export function CheckoutPage() {
  const { items } = useCart();
  const { state } = useAuth();
  const previewItems = items.filter((item) => isPreviewProjectSlug(item.slug));
  const regular = items.filter((item) => !isPreviewProjectSlug(item.slug));
  const preview = new URLSearchParams(window.location.search).get("catalog") === "preview";
  if (preview && isLocalCatalogEnabled()) return <CatalogPreviewCheckout items={previewItems} />;
  if (!regular.length || preview)
    return (
      <CheckoutFrame>
        <div className="max-w-xl space-y-4 rounded-lg border border-line bg-white p-5">
          <p>Choose an eligible project in your cart to continue.</p>
          <ButtonLink href={to("/cart")} variant="ink" data-app-navigation>
            Return to cart
          </ButtonLink>
        </div>
      </CheckoutFrame>
    );
  if (state.status === "signed-in")
    return <CheckoutForm key={state.user.id} user={state.user} items={regular} />;
  return (
    <CheckoutFrame>
      <section className="max-w-xl rounded-lg border border-line bg-white p-5 sm:p-6">
        <h2 className="text-xl font-bold">Sign in to continue</h2>
        <p className="mt-2 text-muted">
          Your cart stays here. Your order, receipt and project files will be available in your
          account.
        </p>
        {state.status === "loading" ? (
          <p role="status" className="mt-4">
            Checking your account…
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink href={authEntry("/login", "/checkout")}>Sign in</ButtonLink>
            <ButtonLink href={authEntry("/signup", "/checkout")} variant="outline">
              Create account
            </ButtonLink>
          </div>
        )}
      </section>
    </CheckoutFrame>
  );
}

function CheckoutFrame({ children, payment = false }: { children: ReactNode; payment?: boolean }) {
  return (
    <CheckoutLayout
      step={payment ? "Payment" : "Details"}
      title="Checkout"
      action={
        <a
          href={to("/cart")}
          data-app-navigation
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-volt-text hover:underline"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to cart
        </a>
      }
    >
      {children}
    </CheckoutLayout>
  );
}

function CheckoutSection({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 border-b border-line px-3 py-4 last:border-b-0 sm:px-5">
      <h2 className="mb-3 flex items-center gap-2.5 text-base font-extrabold">
        <span
          aria-hidden
          className="grid size-6 shrink-0 place-items-center rounded-sm bg-mineral text-xs font-semibold text-alloy"
        >
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

// Retain the current customer's draft across client-side cart navigation.
// The draft stays in this tab's memory and is never written to browser storage.
let checkoutDraft:
  | {
      owner: string;
      name: string;
      phone: string;
      shipping: typeof emptyAddress;
      shippingEdited: boolean;
      savedId: string;
      saveShipping: boolean;
      billingMode: string;
      billing: typeof emptyAddress;
      business: string;
      taxId: string;
    }
  | undefined;
function fromSaved(address: Address) {
  return {
    ...address,
    line2: address.line2 ?? "",
    landmark: address.landmark ?? "",
    country: "IN" as const,
  };
}

function CheckoutForm({ user, items }: { user: User; items: CartItem[] }) {
  const selections = cartSelections(items);
  const hardware = selections?.some((item) => item.deliveryMethod !== "digital") ?? false;
  const draft = checkoutDraft?.owner === user.id ? checkoutDraft : undefined;
  const [name, setName] = useState(
    draft?.name ??
      (typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : ""),
  );
  const [phone, setPhone] = useState(draft?.phone ?? "");
  const [shipping, setShipping] = useState(draft?.shipping ?? emptyAddress);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [savedId, setSavedId] = useState(draft?.savedId ?? "");
  const shippingEdited = useRef(draft?.shippingEdited ?? false);
  const [saveShipping, setSaveShipping] = useState(draft?.saveShipping ?? false);
  const addressId = useRef<string | null>(null);
  const [billingMode, setBillingMode] = useState(
    draft?.billingMode === "separate" ? "separate" : hardware ? "shipping" : "contact",
  );
  const [billing, setBilling] = useState(draft?.billing ?? emptyAddress);
  const [business, setBusiness] = useState(draft?.business ?? "");
  const [taxId, setTaxId] = useState(draft?.taxId ?? "");
  const [busy, setBusy] = useState(false);
  const [recoverOrder, setRecoverOrder] = useState("");
  const working = useRef(false);
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLDivElement>(null);
  const pin = hardware && pinPattern.test(shipping.pin) ? shipping.pin : null;
  const { state, retry } = useCommerceQuote(selections, pin);
  const ready = state.status === "ready" ? state.value : null;
  const quote = ready?.quote ?? null;

  useEffect(() => {
    let active = true;
    void loadProfile(user.id)
      .then((profile) => {
        if (!active) return;
        setName((current) => current || profile.full_name);
        setPhone((current) => current || (profile.phone_number?.match(/\d{10}$/)?.[0] ?? ""));
      })
      .catch(() => {});
    if (hardware)
      void loadAddresses(user.id)
        .then((data) => {
          if (!active) return;
          setAddresses(data.addresses);
          const preferred = data.addresses.find((item) => item.id === data.defaultId);
          if (preferred && !shippingEdited.current) {
            setSavedId(preferred.id);
            setShipping(fromSaved(preferred));
          }
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [user.id, hardware]);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  useEffect(() => {
    checkoutDraft = {
      owner: user.id,
      name,
      phone,
      shipping,
      shippingEdited: shippingEdited.current,
      savedId,
      saveShipping,
      billingMode,
      billing,
      business,
      taxId,
    };
  }, [
    user.id,
    name,
    phone,
    shipping,
    savedId,
    saveShipping,
    billingMode,
    billing,
    business,
    taxId,
  ]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selections || !quote?.serviceable || !ready?.paymentsEnabled || working.current) return;
    setError("");
    setBusy(true);
    working.current = true;
    try {
      if (hardware && saveShipping && !savedId) {
        addressId.current ??= crypto.randomUUID();
        const { country: _country, ...values } = shipping;
        await saveAddress(
          user.id,
          { ...values, line2: values.line2 || null, landmark: values.landmark || null },
          addressId.current,
          false,
        );
      }
      const started = await startCheckout({
        items: selections,
        reviewedQuote: quote,
        name,
        phone,
        shipping: hardware ? shipping : null,
        billing:
          billingMode === "shipping"
            ? "shipping"
            : billingMode === "separate"
              ? { ...billing, business, taxId }
              : null,
      });
      const destination = to(checkoutReturnPath(started.orderId));
      if ("sessionId" in started) {
        setRecoverOrder(destination);
        try {
          await openCashfree(started);
        } catch {
          pushAppLocation(destination);
        }
        return;
      }
      pushAppLocation(destination);
    } catch (failure) {
      if (failure instanceof CheckoutError && failure.code === "SIGN_IN") {
        window.location.assign(authEntry("/login", "/checkout"));
        return;
      }
      if (failure instanceof CheckoutError && failure.code === "REVIEW_ORDER") retry();
      setError(
        failure instanceof CheckoutError
          ? failure.message
          : "Checkout could not continue. Check your details and try again.",
      );
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  return (
    <CheckoutFrame payment={busy || !!recoverOrder}>
      <form onSubmit={(event) => void submit(event)} className="commerce-grid min-w-0">
        <div className="min-w-0 rounded-lg border border-alloy/15 bg-white">
          <CheckoutSection number={1} title="Contact details">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="min-w-0 text-sm font-semibold">
                Full name
                <input
                  className={checkoutInput}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                />
              </label>
              <label className="min-w-0 text-sm font-semibold">
                Mobile number
                <input
                  className={checkoutInput}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  required
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  pattern="[6-9][0-9]{9}"
                />
              </label>
              <label className="min-w-0 text-sm font-semibold sm:col-span-2">
                Account email
                <input
                  className={checkoutInput + " bg-mineral"}
                  type="email"
                  value={user.email ?? ""}
                  readOnly
                  autoComplete="email"
                />
              </label>
            </div>
          </CheckoutSection>
          <CheckoutSection number={2} title="Delivery">
            {selections?.some((item) => item.deliveryMethod !== "physical_kit") && (
              <p className="flex items-start gap-2 text-sm text-alloy">
                <Download className="mt-0.5 size-4 shrink-0 text-volt-text" aria-hidden="true" />
                Digital files appear in My Projects once payment and access are confirmed.
              </p>
            )}
            {hardware && (
              <div className="mt-2 space-y-1">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Box className="size-4 text-volt-text" aria-hidden="true" /> Hardware ships to
                  eligible PIN codes in India.
                </p>
                {quote?.items
                  .filter((item) => item.requiresShippingAddress)
                  .map((item) => (
                    <p key={item.projectId} className="text-sm text-muted">
                      {item.projectTitle} · {item.deliveryEstimate}
                    </p>
                  ))}
              </div>
            )}
          </CheckoutSection>
          {hardware && (
            <CheckoutSection number={3} title="Shipping address">
              {addresses.length > 0 && (
                <label className="mb-3 block text-sm font-semibold">
                  Saved address
                  <select
                    className={checkoutInput}
                    value={savedId}
                    onChange={(event) => {
                      shippingEdited.current = true;
                      setSavedId(event.target.value);
                      const saved = addresses.find((item) => item.id === event.target.value);
                      setShipping(saved ? fromSaved(saved) : emptyAddress);
                    }}
                  >
                    <option value="">Enter a new address</option>
                    {addresses.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.recipient} · {item.city} {item.pin}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <CheckoutAddress
                value={shipping}
                onChange={(address) => {
                  shippingEdited.current = true;
                  setSavedId("");
                  setShipping(address);
                }}
              />
              {!savedId && (
                <label className="mt-1 flex min-h-11 items-center gap-2 text-sm font-medium">
                  <input
                    className="size-4 accent-alloy"
                    type="checkbox"
                    checked={saveShipping}
                    onChange={(event) => setSaveShipping(event.target.checked)}
                  />
                  Save this address to my account
                </label>
              )}
              {pin && (
                <p role="status" className="mt-2 flex items-center gap-2 text-sm text-muted">
                  {state.status === "loading" ? (
                    "Checking delivery to this PIN…"
                  ) : quote?.serviceable ? (
                    <>
                      <Check className="size-4 text-success" aria-hidden="true" /> Delivery
                      available to this PIN
                    </>
                  ) : quote ? (
                    "Delivery is unavailable to this PIN. Try another address."
                  ) : (
                    "Delivery could not be checked."
                  )}
                </p>
              )}
            </CheckoutSection>
          )}
          <CheckoutSection number={hardware ? 4 : 3} title="Billing details">
            <label className="block text-sm font-semibold">
              Billing address
              <select
                className={checkoutInput}
                value={billingMode}
                onChange={(event) => setBillingMode(event.target.value)}
              >
                {hardware ? (
                  <option value="shipping">Use shipping address</option>
                ) : (
                  <option value="contact">Use account contact details</option>
                )}
                <option value="separate">Enter a billing address</option>
              </select>
            </label>
            {billingMode === "separate" && (
              <div className="mt-3 space-y-3">
                <CheckoutAddress billing value={billing} onChange={setBilling} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="min-w-0 text-sm font-semibold">
                    Business name (optional)
                    <input
                      className={checkoutInput}
                      value={business}
                      onChange={(event) => setBusiness(event.target.value)}
                      maxLength={120}
                      required={Boolean(taxId)}
                      autoComplete="organization"
                    />
                  </label>
                  <label className="min-w-0 text-sm font-semibold">
                    GSTIN (optional)
                    <input
                      className={checkoutInput}
                      value={taxId}
                      onChange={(event) => setTaxId(event.target.value.toUpperCase())}
                      maxLength={15}
                      pattern="[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]"
                    />
                  </label>
                </div>
              </div>
            )}
          </CheckoutSection>
          <CheckoutSection number={hardware ? 5 : 4} title="Payment">
            <p className="flex items-start gap-2 text-sm text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
              {ready?.mode === "sandbox"
                ? "Cashfree sandbox · test payment only."
                : "Payment details are entered securely on Cashfree."}
            </p>
          </CheckoutSection>
        </div>
        <div
          className={
            quote && quote.items.length <= 2 && !error ? "commerce-sticky min-w-0" : "min-w-0"
          }
        >
          <OrderSummary
            quote={quote}
            images={new Map(items.map((item) => [item.slug, item.configuration?.imageUrl]))}
          >
            {state.status === "loading" && (
              <p role="status" className="text-sm text-muted">
                Checking current price and availability…
              </p>
            )}
            {state.status === "error" && (
              <div role="alert" className="text-sm text-volt-text">
                <p>{state.message}</p>
                <Button variant="ghost" onClick={retry}>
                  Check again
                </Button>
              </div>
            )}
            {!selections && (
              <p role="alert" className="text-sm text-volt-text">
                Open the cart and select a valid edition for every project.
              </p>
            )}
            {ready && !ready.paymentsEnabled && (
              <p role="status" className="text-sm text-volt-text">
                Payments are temporarily unavailable. Your selections stay in your cart.
              </p>
            )}
            {error && (
              <div
                role="alert"
                tabIndex={-1}
                ref={errorRef}
                className="rounded-md bg-volt-tint p-3 text-sm text-volt-text"
              >
                {error}
              </div>
            )}
            {recoverOrder && !busy && (
              <ButtonLink className="w-full" href={recoverOrder} data-app-navigation>
                Check saved order
              </ButtonLink>
            )}
            <Button
              className="h-auto min-h-11 w-full whitespace-normal px-3 py-2"
              type="submit"
              disabled={!ready?.paymentsEnabled || !quote?.serviceable || busy || !!recoverOrder}
            >
              {busy
                ? "Opening Cashfree…"
                : quote
                  ? "Pay " + formatExactPrice(quote.totalPaise) + " with Cashfree"
                  : "Continue to payment"}
              {!busy && <ArrowRight className="size-4 shrink-0" aria-hidden="true" />}
            </Button>
          </OrderSummary>
        </div>
      </form>
    </CheckoutFrame>
  );
}
