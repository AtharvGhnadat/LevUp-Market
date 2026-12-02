import { createClient } from "npm:@supabase/supabase-js@2.119.0";
import {
  type Gateway,
  type Evidence,
  cashfreeConfig,
  createProviderOrder,
  paise,
  verifyProviderOrder,
  verifyWebhookSignature,
} from "../_shared/commerce-cashfree.ts";
import {
  isDeliveryMethod,
  mobilePattern,
  orderPattern,
  pinPattern,
  projectSlugPattern,
  uuidPattern,
  type Contact,
  type DeliveryAddress,
  type Fulfillment,
  type GatewayMode,
  type OrderPayment,
  type PaymentState,
  type Quote,
  type Selection,
} from "../_shared/commerce-types.ts";

const env = (name: string) => Deno.env.get(name);
const defaultOrigins = ["http://localhost:8443", "http://127.0.0.1:8443"];
const providerIdPattern = /^lp_[a-f0-9]{32}$/;
const paidOrderStates = ["paid", "in_progress", "qa_review", "shipped", "delivered"];
const privateOrderFields =
  "id,user_id,status,paid_at,total_paise,currency,checkout_contact,pricing_snapshot";
const attemptFields = "id,order_id,provider_order_id,provider_mode,status,session_id,expires_at";

type Purchase = {
  id: string;
  user_id: string;
  status: string;
  paid_at: string | null;
  total_paise: number;
  currency: string;
  checkout_contact: Contact;
  pricing_snapshot: Quote & { seller: unknown };
};
type Attempt = {
  id: string;
  order_id: string;
  provider_order_id: string;
  provider_mode: GatewayMode;
  status: Exclude<PaymentState, "refunded">;
  session_id: string | null;
  expires_at: string;
};

class CommerceError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

function database() {
  const url = env("SUPABASE_URL");
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key)
    throw new CommerceError(503, "UNAVAILABLE", "Checkout is temporarily unavailable.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          signal: AbortSignal.any([
            AbortSignal.timeout(8000),
            ...(init?.signal ? [init.signal] : []),
          ]),
        }),
    },
  });
}
type Database = ReturnType<typeof database>;

function dbResult<T>(result: { data: T; error: null | { code?: string; message: string } }) {
  if (!result.error) return result.data;
  const code = result.error.code ?? "";
  if (code === "PT409") throw new CommerceError(409, "REVIEW_ORDER", result.error.message);
  if (code === "PT429") throw new CommerceError(429, "RATE_LIMIT", result.error.message);
  if (code === "PT503") throw new CommerceError(503, "PRICING_SETUP", result.error.message);
  if (code === "PT404") throw new CommerceError(404, "ORDER_UNAVAILABLE", "Order unavailable.");
  if (["22023", "42501", "22P02"].includes(code)) {
    throw new CommerceError(
      422,
      "INVALID_SELECTION",
      "Check project availability, edition, and delivery in your cart.",
    );
  }
  throw new Error("Commerce database operation failed (" + code + ").");
}

function invalid(message: string): never {
  throw new CommerceError(422, "INVALID_INPUT", message);
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return invalid("Check the information and try again.");
  return value as Record<string, unknown>;
}
function hasControlCharacter(value: string) {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}
function field(value: unknown, min: number, max: number, label: string) {
  const text = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  if (text.length < min || text.length > max || hasControlCharacter(text))
    return invalid("Check " + label + ".");
  return text;
}
function address(input: unknown): DeliveryAddress {
  const data = record(input);
  const phone = field(data.phone, 10, 10, "recipient mobile number");
  const pin = field(data.pin, 6, 6, "postal PIN");
  if (!pinPattern.test(pin) || !mobilePattern.test(phone) || data.country !== "IN")
    return invalid("Check the Indian delivery address and mobile number.");
  return {
    recipient: field(data.recipient, 2, 80, "recipient name"),
    phone,
    pin,
    country: "IN",
    line1: field(data.line1, 4, 160, "address line 1"),
    line2: field(data.line2, 0, 160, "address line 2"),
    landmark: field(data.landmark, 0, 120, "landmark"),
    city: field(data.city, 2, 80, "city"),
    region: field(data.region, 2, 80, "state"),
  };
}
function selections(input: unknown): Selection[] {
  if (!Array.isArray(input) || !input.length || input.length > 25)
    return invalid("Choose between 1 and 25 projects.");
  return input.map((entry) => {
    const item = record(entry);
    const slug = field(item.projectSlug, 1, 100, "project");
    const packageId = field(item.packageId, 36, 36, "edition");
    if (
      !projectSlugPattern.test(slug) ||
      !uuidPattern.test(packageId) ||
      !isDeliveryMethod(item.deliveryMethod)
    )
      return invalid("Select an available edition and delivery method for every project.");
    return { projectSlug: slug, packageId, deliveryMethod: item.deliveryMethod };
  });
}
function billing(input: unknown) {
  if (input == null) return null;
  const data = record(input);
  const contactAddress = address(data);
  const business = field(data.business, 0, 120, "business name");
  const taxId = field(data.taxId, 0, 15, "billing GSTIN").toUpperCase();
  if (taxId && (!business || !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(taxId)))
    return invalid("Enter a business name and a valid GSTIN format.");
  return { ...contactAddress, business, taxId };
}
function gatewayUrls() {
  try {
    const callback = new URL(env("COMMERCE_RETURN_URL") ?? "");
    const webhook = new URL(env("COMMERCE_WEBHOOK_URL") ?? "");
    for (const url of [callback, webhook]) {
      if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash)
        return null;
    }
    if (
      !callback.pathname.endsWith("/checkout/return") ||
      !webhook.pathname.endsWith("/commerce/webhook")
    )
      return null;
    return { callback, webhook };
  } catch {
    return null;
  }
}

async function bodyBytes(req: Request, max: number) {
  const stream = req.body?.getReader();
  if (!stream) throw new CommerceError(400, "INVALID_BODY", "Request data is required.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await stream.read();
      if (done) break;
      length += value.byteLength;
      if (length > max) {
        await stream.cancel();
        throw new CommerceError(413, "PAYLOAD_TOO_LARGE", "Request is too large.");
      }
      chunks.push(value);
    }
  } finally {
    stream.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}
function parseBody(bytes: Uint8Array) {
  try {
    return record(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)));
  } catch {
    throw new CommerceError(400, "INVALID_BODY", "Request data is invalid.");
  }
}
async function customer(db: Database, req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) throw new CommerceError(401, "SIGN_IN", "Sign in to continue.");
  const { data, error } = await db.auth.getUser(token);
  if (error && (error.status ?? 500) >= 500)
    throw new CommerceError(
      503,
      "AUTH_UNAVAILABLE",
      "Account verification is temporarily unavailable.",
    );
  const user = data.user;
  if (error || !user?.email || !user.email_confirmed_at || user.is_anonymous)
    throw new CommerceError(401, "SIGN_IN", "Sign in with a verified account to continue.");
  return { id: user.id, email: user.email };
}
function readOrderId(value: unknown) {
  if (typeof value !== "string" || !orderPattern.test(value))
    return invalid("Check the order reference.");
  return value;
}
async function readPurchase(db: Database, orderId: string, owner?: string) {
  let query = db.from("orders").select(privateOrderFields).eq("id", orderId);
  if (owner) query = query.eq("user_id", owner);
  const order = dbResult(await query.maybeSingle<Purchase>());
  if (!order?.pricing_snapshot)
    throw new CommerceError(404, "ORDER_UNAVAILABLE", "Order unavailable.");
  return order;
}
async function recentAttempt(db: Database, orderId: string) {
  const result = dbResult(
    await db
      .from("checkout_attempts")
      .select(attemptFields)
      .eq("order_id", orderId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single<Attempt>(),
  );
  if (!result) throw new Error("Payment attempt is missing.");
  return result;
}
async function synchronize(
  db: Database,
  gateway: Gateway,
  order: Purchase,
  attempt: Attempt,
  requestId: string,
  source: "webhook" | "status" | "reconcile",
  allowRecent = false,
) {
  if (gateway.mode !== attempt.provider_mode)
    throw new CommerceError(503, "UNAVAILABLE", "The original payment environment is unavailable.");
  if (source !== "webhook" && !allowRecent) {
    const claimed = dbResult(await db.rpc("commerce_claim_check", { p_attempt: attempt.id }));
    if (!claimed) return;
  }
  const evidence = await verifyProviderOrder(
    gateway,
    {
      providerOrderId: attempt.provider_order_id,
      totalPaise: order.total_paise,
    },
    requestId,
    !attempt.session_id && Date.parse(attempt.expires_at) <= Date.now(),
  );
  await settle(db, order, attempt, evidence, source);
}
async function settle(
  db: Database,
  order: Purchase,
  attempt: Attempt,
  evidence: Evidence,
  source: "webhook" | "status" | "reconcile",
) {
  const event = [attempt.provider_order_id, evidence.state, evidence.paymentId ?? "order"].join(
    ":",
  );
  dbResult(
    await db.rpc("commerce_apply_payment", {
      p_attempt: attempt.id,
      p_event: event,
      p_status: evidence.state,
      p_payment_id: evidence.paymentId,
      p_paise: order.total_paise,
      p_currency: order.currency,
      p_metadata: {
        source,
        providerOrderId: attempt.provider_order_id,
        paymentId: evidence.paymentId,
      },
    }),
  );
}
async function status(
  db: Database,
  order: Purchase,
  attempt: Attempt,
  gateway: Gateway | null,
): Promise<OrderPayment> {
  const purchased = paidOrderStates.includes(order.status);
  const state: PaymentState = purchased
    ? "paid"
    : order.status === "refunded"
      ? "refunded"
      : order.status === "cancelled"
        ? "cancelled"
        : attempt.status;
  const [document, fulfillment, entitlement] = await Promise.all([
    db.from("order_documents").select("order_id").eq("order_id", order.id).maybeSingle(),
    db
      .from("order_fulfillments")
      .select("status,tracking_reference,dispatched_at")
      .eq("order_id", order.id)
      .maybeSingle<Fulfillment>(),
    purchased
      ? db
          .from("deliverable_entitlements")
          .select("id,project_deliverable_files!inner(id)")
          .eq("order_id", order.id)
          .eq("user_id", order.user_id)
          .eq("is_active", true)
          .eq("project_deliverable_files.is_active", true)
          .limit(1)
          .maybeSingle()
      : null,
  ]);
  const { seller: _seller, ...quote } = order.pricing_snapshot;
  return {
    orderId: order.id,
    state,
    mode: attempt.provider_mode,
    quote,
    canResume:
      !!gatewayUrls() &&
      gateway?.mode === attempt.provider_mode &&
      order.status === "pending_payment" &&
      !["pending", "paid"].includes(state),
    hasReceipt: !!dbResult(document),
    paidAt: purchased ? order.paid_at : null,
    hasDigitalAccess: !!entitlement && !!dbResult(entitlement),
    fulfillment: dbResult(fulfillment),
  };
}
async function session(
  db: Database,
  owner: string,
  orderId: string,
  gateway: Gateway,
  requestId: string,
  previous?: Attempt,
) {
  const urls = gatewayUrls();
  if (!urls) throw new CommerceError(503, "PAYMENTS_UNAVAILABLE", "Payment setup is pending.");
  const order = await readPurchase(db, orderId, owner);
  let attempt = await recentAttempt(db, orderId);
  if (order.status !== "pending_payment" || attempt.provider_mode !== gateway.mode)
    throw new CommerceError(409, "CHECK_ORDER", "Open your order to check its payment status.");
  if (previous?.status === "expired") {
    dbResult(
      await db.rpc("commerce_retry_expired", {
        p_user: owner,
        p_order: orderId,
        p_previous: previous.id,
      }),
    );
    attempt = await recentAttempt(db, orderId);
  }
  if (["pending", "expired", "paid"].includes(attempt.status))
    throw new CommerceError(
      409,
      "CHECK_ORDER",
      "Check the existing payment status before trying again.",
    );
  if (attempt.session_id) return { orderId, mode: gateway.mode, sessionId: attempt.session_id };
  urls.callback.searchParams.set("order", order.id);
  const id = await createProviderOrder(
    gateway,
    {
      attemptId: attempt.id,
      providerOrderId: attempt.provider_order_id,
      orderId: order.id,
      userId: owner,
      totalPaise: order.total_paise,
      contact: order.checkout_contact,
      expiresAt: attempt.expires_at,
      returnUrl: urls.callback.href,
      webhookUrl: urls.webhook.href,
    },
    requestId,
  );
  dbResult(
    await db
      .from("checkout_attempts")
      .update({ session_id: id })
      .eq("id", attempt.id)
      .is("session_id", null),
  );
  return { orderId, mode: gateway.mode, sessionId: id };
}

Deno.serve(async (req) => {
  const requestId = crypto.randomUUID();
  const url = new URL(req.url);
  const action = url.pathname.split("/").at(-1);
  const origin = req.headers.get("origin");
  const origins = env("SITE_ALLOWED_ORIGINS")
    ?.split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const cors = new Headers({
    "Cache-Control": "no-store",
    Vary: "Origin",
    "X-Request-Id": requestId,
  });
  if (origin && (origins?.length ? origins : defaultOrigins).includes(origin)) {
    cors.set("Access-Control-Allow-Origin", origin);
    cors.set("Access-Control-Allow-Headers", "authorization, apikey, content-type, x-client-info");
    cors.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  const json = (output: unknown, code = 200) => {
    const headers = new Headers(cors);
    headers.set("Content-Type", "application/json");
    return new Response(JSON.stringify(output), { status: code, headers });
  };
  if (origin && !cors.has("Access-Control-Allow-Origin"))
    return json({ error: "Origin unavailable." }, 403);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const gateway = cashfreeConfig(env);
    if (action === "webhook") {
      const raw = await bodyBytes(req, 64_000);
      if (
        !gateway ||
        !(await verifyWebhookSignature(
          raw,
          req.headers.get("x-webhook-timestamp") ?? "",
          req.headers.get("x-webhook-signature") ?? "",
          gateway.secret,
        ))
      )
        throw new CommerceError(401, "SIGNATURE", "Invalid signature.");
      const event = parseBody(raw);
      const types: Record<string, string> = {
        PAYMENT_SUCCESS_WEBHOOK: "SUCCESS",
        PAYMENT_FAILED_WEBHOOK: "FAILED",
        PAYMENT_USER_DROPPED_WEBHOOK: "USER_DROPPED",
      };
      const eventType = typeof event.type === "string" ? event.type : "";
      const expectedStatus = Object.hasOwn(types, eventType) ? types[eventType] : undefined;
      if (!expectedStatus) return json({ received: true });
      const wrapper = record(event.data);
      const providerOrder = record(wrapper.order);
      const payment = record(wrapper.payment);
      const providerId = providerOrder.order_id;
      if (
        typeof providerId !== "string" ||
        !providerIdPattern.test(providerId) ||
        payment.payment_status !== expectedStatus ||
        !/^[a-z0-9_-]{1,80}$/i.test(String(payment.cf_payment_id ?? ""))
      )
        return invalid("Invalid event.");
      const db = database();
      const attempt = dbResult(
        await db
          .from("checkout_attempts")
          .select(attemptFields)
          .eq("provider_order_id", providerId)
          .maybeSingle<Attempt>(),
      );
      if (!attempt || attempt.provider_mode !== gateway.mode) return json({ received: true });
      const order = await readPurchase(db, attempt.order_id);
      if (
        expectedStatus === "SUCCESS" &&
        (payment.payment_currency !== order.currency ||
          paise(payment.payment_amount) !== order.total_paise)
      )
        return invalid("Payment evidence does not match the order.");
      if (attempt.status === "paid" && expectedStatus !== "SUCCESS")
        return json({ received: true });
      await synchronize(db, gateway, order, attempt, requestId, "webhook");
      const latest = await readPurchase(db, attempt.order_id);
      if (
        expectedStatus === "SUCCESS" &&
        !paidOrderStates.includes(latest.status) &&
        latest.status !== "refunded"
      )
        throw new CommerceError(503, "PAYMENT_CHECK", "Payment confirmation is being reconciled.");
      return json({ received: true });
    }
    if (action === "reconcile") {
      const secret = env("COMMERCE_RECONCILE_SECRET");
      if (!secret || secret.length < 32 || req.headers.get("authorization") !== "Bearer " + secret)
        throw new CommerceError(401, "UNAUTHORIZED", "Authorization required.");
      if (!gateway) throw new CommerceError(503, "UNAVAILABLE", "Payment gateway unavailable.");
      const db = database();
      const attempts =
        dbResult(
          await db
            .from("checkout_attempts")
            .select(attemptFields + ",orders!inner(status)")
            .eq("orders.status", "pending_payment")
            .eq("provider_mode", gateway.mode)
            .not("session_id", "is", null)
            .neq("status", "expired")
            .or(
              "last_checked_at.is.null,last_checked_at.lt." +
                new Date(Date.now() - 60_000).toISOString(),
            )
            .order("last_checked_at", { ascending: true, nullsFirst: true })
            .limit(12)
            .returns<Attempt[]>(),
        ) ?? [];
      const results = await Promise.allSettled(
        attempts.map(async (attempt) =>
          synchronize(
            db,
            gateway,
            await readPurchase(db, attempt.order_id),
            attempt,
            requestId,
            "reconcile",
          ),
        ),
      );
      const failures = results.filter((result) => result.status === "rejected").length;
      if (failures)
        console.warn(JSON.stringify({ event: "commerce.reconcile_partial", requestId, failures }));
      return json({ checked: results.length, failures });
    }
    if (!["quote", "start", "status", "resume", "receipt"].includes(action ?? ""))
      return json({ error: "Action unavailable." }, 404);
    const db = database();
    const input = parseBody(await bodyBytes(req, 96_000));
    if (action === "quote") {
      const pin = typeof input.pin === "string" && pinPattern.test(input.pin) ? input.pin : null;
      const quote = dbResult(
        await db.rpc("commerce_quote", { p_items: selections(input.items), p_pin: pin }),
      );
      return json({
        quote,
        paymentsEnabled: !!gateway && !!gatewayUrls(),
        mode: gateway?.mode ?? null,
      });
    }
    const owner = await customer(db, req);
    if (action === "start") {
      if (!gateway || !gatewayUrls())
        throw new CommerceError(
          503,
          "PAYMENTS_UNAVAILABLE",
          "Payments are temporarily unavailable.",
        );
      const mode = gateway.mode;
      const name = field(input.name, 2, 80, "your full name");
      const phone = field(input.phone, 10, 10, "your mobile number");
      if (!mobilePattern.test(phone))
        return invalid("Enter a valid 10-digit Indian mobile number.");
      const shipping = input.shipping == null ? null : address(input.shipping);
      const saved = dbResult(
        await db.rpc("commerce_create_order", {
          p_user: owner.id,
          p_mode: mode,
          p_items: selections(input.items),
          p_pin: shipping?.pin ?? null,
          p_reviewed_quote: record(input.reviewedQuote),
          p_contact: { name, phone, email: owner.email },
          p_shipping: shipping,
          p_billing: input.billing === "shipping" ? shipping : billing(input.billing),
        }),
      ) as { orderId: string; existing: boolean };
      if (saved.existing) return json({ orderId: saved.orderId, existing: true });
      try {
        return json(await session(db, owner.id, saved.orderId, gateway, requestId));
      } catch {
        console.warn(
          JSON.stringify({ event: "commerce.start_recovery", requestId, orderId: saved.orderId }),
        );
        return json({ orderId: saved.orderId, existing: true });
      }
    }
    const orderId = readOrderId(input.orderId);
    const order = await readPurchase(db, orderId, owner.id);
    if (action === "receipt") {
      const document = dbResult(
        await db
          .from("order_documents")
          .select("number,issued_at,snapshot")
          .eq("order_id", orderId)
          .maybeSingle(),
      );
      if (!document)
        throw new CommerceError(
          404,
          "DOCUMENT_UNAVAILABLE",
          "Receipt is available after confirmed payment.",
        );
      const headers = new Headers(cors);
      headers.set("Content-Type", "application/pdf");
      headers.set(
        "Content-Disposition",
        'attachment; filename="LevUp-receipt-' + document.number + '.pdf"',
      );
      const bucket = db.storage.from("commerce-receipts");
      const path = order.id + "/" + document.number + ".pdf";
      const stored = await bucket.download(path);
      if (stored.data) return new Response(stored.data, { headers });
      const { buildReceipt } = await import("./receipt.ts");
      const bytes = await buildReceipt(orderId, document);
      const saved = await bucket.upload(path, bytes, {
        contentType: "application/pdf",
        upsert: false,
      });
      if (!saved.error) return new Response(bytes, { headers });
      const concurrent = await bucket.download(path);
      if (!concurrent.data) throw new Error("Receipt storage is unavailable.");
      return new Response(concurrent.data, { headers });
    }
    let attempt = await recentAttempt(db, orderId);
    const checkable =
      order.status === "pending_payment" &&
      attempt.status !== "expired" &&
      (!!attempt.session_id || Date.parse(attempt.expires_at) <= Date.now());
    if (gateway && checkable) {
      if (action === "resume") {
        const claimed = dbResult(await db.rpc("commerce_claim_check", { p_attempt: attempt.id }));
        if (!claimed)
          throw new CommerceError(
            429,
            "RATE_LIMIT",
            "Wait a moment while the existing payment is checked.",
          );
      }
      await synchronize(db, gateway, order, attempt, requestId, "status", action === "resume");
      attempt = await recentAttempt(db, orderId);
    }
    const current = await readPurchase(db, orderId, owner.id);
    if (action === "resume") {
      if (!gateway || (attempt.status === "pending" && checkable))
        throw new CommerceError(409, "CHECK_ORDER", "Wait for the existing payment to finish.");
      return json(await session(db, owner.id, orderId, gateway, requestId, attempt));
    }
    return json(await status(db, current, attempt, gateway));
  } catch (error) {
    if (error instanceof CommerceError)
      return json({ error: error.message, code: error.code, requestId }, error.status);
    console.error(
      JSON.stringify({
        event: "commerce.error",
        action,
        requestId,
        errorType: error instanceof Error ? error.name : "unknown",
      }),
    );
    return json(
      {
        error: "We could not confirm the request. Check your order or try again.",
        code: "UNAVAILABLE",
        requestId,
      },
      503,
    );
  }
});
