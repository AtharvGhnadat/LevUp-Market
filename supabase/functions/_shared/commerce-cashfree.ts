import type { Contact, GatewayMode, PaymentState } from "./commerce-types.ts";

type Environment = (name: string) => string | undefined;
export type Gateway = { mode: GatewayMode; appId: string; secret: string; baseUrl: string };
type ProviderOrder = {
  order_id: string;
  order_currency: string;
  order_amount: number;
  order_status: string;
  payment_session_id?: string;
};
type ProviderPayment = {
  cf_payment_id: string | number;
  payment_status: string;
  payment_amount: number;
  payment_currency: string;
  payment_time?: string;
};
export type Evidence = {
  state: Exclude<PaymentState, "created" | "refunded">;
  paymentId: string | null;
};

export function cashfreeConfig(env: Environment): Gateway | null {
  const mode = env("CASHFREE_ENV")?.trim();
  const appId = env("CASHFREE_APP_ID")?.trim();
  const secret = env("CASHFREE_CLIENT_SECRET")?.trim();
  if (
    env("CASHFREE_PAYMENTS_ENABLED") !== "true" ||
    (mode !== "sandbox" && mode !== "production") ||
    (mode === "sandbox" && env("CASHFREE_SANDBOX_ROTATION_CONFIRMED") !== "true") ||
    (mode === "production" && env("CASHFREE_LIVE_APPROVED") !== "true") ||
    !appId ||
    !secret ||
    /^your[-_]/i.test(appId) ||
    /^your[-_]/i.test(secret)
  )
    return null;
  return {
    mode,
    appId,
    secret,
    baseUrl: mode === "sandbox" ? "https://sandbox.cashfree.com/pg" : "https://api.cashfree.com/pg",
  };
}

export function paise(amount: unknown) {
  if (typeof amount !== "number" && typeof amount !== "string") return null;
  const literal = String(amount);
  if (!/^\d+(?:\.\d{1,2})?$/.test(literal)) return null;
  const [rupees, fraction = ""] = literal.split(".");
  const result = Number(rupees) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(result) ? result : null;
}

async function providerRequest<T>(
  gateway: Gateway,
  path: string,
  requestId: string,
  options?: {
    idempotencyKey: string;
    body: unknown;
  },
): Promise<T> {
  const headers = new Headers({
    "x-api-version": "2026-01-01",
    "x-client-id": gateway.appId,
    "x-client-secret": gateway.secret,
    "x-request-id": requestId,
    Accept: "application/json",
  });
  if (options) {
    headers.set("x-idempotency-key", options.idempotencyKey);
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(gateway.baseUrl + path, {
    method: options ? "POST" : "GET",
    body: options ? JSON.stringify(options.body) : undefined,
    headers,
    signal: AbortSignal.timeout(8500),
    redirect: "error",
  });
  if (!response.ok) throw new ProviderError(response.status);
  return response.json() as Promise<T>;
}

class ProviderError extends Error {
  constructor(readonly status: number) {
    super("Cashfree request failed (" + status + ").");
  }
}

export async function createProviderOrder(
  gateway: Gateway,
  order: {
    attemptId: string;
    providerOrderId: string;
    orderId: string;
    userId: string;
    totalPaise: number;
    contact: Contact;
    expiresAt: string;
    returnUrl: string;
    webhookUrl: string;
  },
  requestId: string,
) {
  const created = await providerRequest<ProviderOrder>(gateway, "/orders", requestId, {
    idempotencyKey: order.attemptId,
    body: {
      order_id: order.providerOrderId,
      order_amount: order.totalPaise / 100,
      order_currency: "INR",
      order_expiry_time: order.expiresAt,
      customer_details: {
        customer_id: order.userId,
        customer_name: order.contact.name,
        customer_email: order.contact.email,
        customer_phone: order.contact.phone,
      },
      order_meta: { return_url: order.returnUrl, notify_url: order.webhookUrl },
      order_note: order.orderId,
    },
  });
  if (
    created.order_id !== order.providerOrderId ||
    created.order_currency !== "INR" ||
    paise(created.order_amount) !== order.totalPaise ||
    created.order_status !== "ACTIVE" ||
    typeof created.payment_session_id !== "string" ||
    !created.payment_session_id
  ) {
    throw new Error("Cashfree did not return the expected open payment session.");
  }
  return created.payment_session_id;
}

export function paymentEvidence(
  order: ProviderOrder,
  payments: ProviderPayment[],
  expected: {
    providerOrderId: string;
    totalPaise: number;
  },
): Evidence {
  if (
    order.order_id !== expected.providerOrderId ||
    order.order_currency !== "INR" ||
    paise(order.order_amount) !== expected.totalPaise ||
    !Array.isArray(payments)
  ) {
    throw new Error("Cashfree order does not match the stored order.");
  }
  const successful = payments.filter((payment) => payment.payment_status === "SUCCESS");
  const success = successful.find(
    (payment) =>
      payment.payment_currency === "INR" && paise(payment.payment_amount) === expected.totalPaise,
  );
  if (success) {
    const paymentId = String(success.cf_payment_id ?? "");
    if (!/^[a-z0-9_-]{1,80}$/i.test(paymentId)) throw new Error("Missing payment reference.");
    return { state: "paid", paymentId };
  }
  if (successful.length || order.order_status === "PAID") {
    throw new Error("Cashfree settlement requires reconciliation.");
  }
  if (payments.some((payment) => ["PENDING", "FLAGGED"].includes(payment.payment_status))) {
    return { state: "pending", paymentId: null };
  }
  if (["EXPIRED", "TERMINATED"].includes(order.order_status)) {
    return { state: "expired", paymentId: null };
  }
  if (order.order_status === "TERMINATION_REQUESTED") return { state: "pending", paymentId: null };
  if (order.order_status !== "ACTIVE") throw new Error("Unrecognized Cashfree order state.");
  const latest = [...payments]
    .sort((a, b) => (b.payment_time ?? "").localeCompare(a.payment_time ?? ""))
    .find((payment) =>
      ["FAILED", "USER_DROPPED", "CANCELLED", "VOID"].includes(payment.payment_status),
    );
  if (!latest) return { state: "processing", paymentId: null };
  return {
    state: latest.payment_status === "FAILED" ? "failed" : "cancelled",
    paymentId: String(latest.cf_payment_id ?? "") || null,
  };
}

export async function verifyProviderOrder(
  gateway: Gateway,
  expected: {
    providerOrderId: string;
    totalPaise: number;
  },
  requestId: string,
  neverOpened = false,
): Promise<Evidence> {
  const path = "/orders/" + encodeURIComponent(expected.providerOrderId);
  let order: ProviderOrder;
  try {
    order = await providerRequest<ProviderOrder>(gateway, path, requestId);
  } catch (error) {
    if (neverOpened && error instanceof ProviderError && error.status === 404) {
      return { state: "expired", paymentId: null };
    }
    throw error;
  }
  // Read transactions after the order so a settlement between the two calls wins.
  const payments = await providerRequest<ProviderPayment[]>(gateway, path + "/payments", requestId);
  return paymentEvidence(order, payments, expected);
}

export async function verifyWebhookSignature(
  raw: Uint8Array,
  timestamp: string,
  signature: string,
  secret: string,
  now = Date.now(),
) {
  if (
    !/^\d{13}$/.test(timestamp) ||
    Math.abs(now - Number(timestamp)) > 5 * 60 * 1000 ||
    !/^[A-Za-z0-9+/]{43}=$/.test(signature)
  )
    return false;
  const encoder = new TextEncoder();
  const prefix = encoder.encode(timestamp);
  const signed = new Uint8Array(prefix.length + raw.length);
  signed.set(prefix);
  signed.set(raw, prefix.length);
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return crypto.subtle.verify(
    "HMAC",
    key,
    Uint8Array.from(atob(signature), (c) => c.charCodeAt(0)),
    signed,
  );
}
