import { load, type CashfreeInstance } from "@cashfreepayments/cashfree-js";
import { getSupabaseAnonKey, getSupabaseUrl, isSupabaseConfigured } from "@/lib/supabase-config";
import { getSupabaseClient } from "@/lib/supabase";
import { requestDeadline } from "@/lib/request-deadline";
import type {
  GatewayMode,
  OrderPayment,
  PaymentSession,
  Quote,
  Selection,
  DeliveryAddress,
} from "../../supabase/functions/_shared/commerce-types";

export class CheckoutError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
  }
}
export type QuoteResponse = { quote: Quote; paymentsEnabled: boolean; mode: GatewayMode | null };
type StartResult = PaymentSession | { orderId: string; existing: true };

async function request(action: string, body: unknown, signedIn: boolean, signal?: AbortSignal) {
  if (!isSupabaseConfigured())
    throw new CheckoutError("Checkout is temporarily unavailable.", "UNAVAILABLE");
  const key = getSupabaseAnonKey();
  const headers = new Headers({ "Content-Type": "application/json", apikey: key });
  if (signedIn) {
    const { data, error } = await getSupabaseClient().auth.getSession();
    if (error || !data.session) throw new CheckoutError("Sign in to continue.", "SIGN_IN");
    headers.set("Authorization", "Bearer " + data.session.access_token);
  }
  const response = await fetch(
    getSupabaseUrl().replace(/\/+$/, "") + "/functions/v1/commerce/" + action,
    {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: requestDeadline(25_000, signal),
      cache: "no-store",
    },
  );
  if (!response.ok) {
    const result = (await response.json().catch(() => null)) as {
      error?: string;
      code?: string;
    } | null;
    throw new CheckoutError(
      result?.error ?? "Checkout is temporarily unavailable.",
      result?.code ?? "UNAVAILABLE",
    );
  }
  return response;
}

export async function quoteCart(items: Selection[], pin: string | null, signal?: AbortSignal) {
  return (await request("quote", { items, pin }, false, signal)).json() as Promise<QuoteResponse>;
}

export async function startCheckout(input: {
  items: Selection[];
  reviewedQuote: Quote;
  name: string;
  phone: string;
  shipping: DeliveryAddress | null;
  billing: (DeliveryAddress & { business?: string; taxId?: string }) | "shipping" | null;
}) {
  return (await request("start", input, true)).json() as Promise<StartResult>;
}

export async function paymentStatus(orderId: string, signal?: AbortSignal) {
  return (await request("status", { orderId }, true, signal)).json() as Promise<OrderPayment>;
}

export async function resumeCheckout(orderId: string) {
  return (await request("resume", { orderId }, true)).json() as Promise<PaymentSession>;
}

const instances = new Map<GatewayMode, Promise<CashfreeInstance>>();
export async function openCashfree(session: PaymentSession) {
  let sdk = instances.get(session.mode);
  if (!sdk) {
    sdk = load({ mode: session.mode }).catch((error: unknown) => {
      instances.delete(session.mode);
      throw error;
    });
    instances.set(session.mode, sdk);
  }
  const cashfree = await sdk;
  const result = await cashfree.checkout({
    paymentSessionId: session.sessionId,
    redirectTarget: "_self",
  });
  if (result && typeof result === "object" && "error" in result && result.error) {
    throw new CheckoutError(
      "Cashfree did not open. Check the saved order before retrying.",
      "GATEWAY",
    );
  }
}

export async function downloadReceipt(orderId: string) {
  const response = await request("receipt", { orderId }, true);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = "LevUp-receipt-" + orderId + ".pdf";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
