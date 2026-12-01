// @vitest-environment node
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  cashfreeConfig,
  paise,
  paymentEvidence,
  verifyWebhookSignature,
} from "../../supabase/functions/_shared/commerce-cashfree";

const expected = { providerOrderId: "lp_fixture", totalPaise: 12345 };
const active = {
  order_id: expected.providerOrderId,
  order_currency: "INR",
  order_amount: 123.45,
  order_status: "ACTIVE",
};
const payment = {
  cf_payment_id: "10000001",
  payment_amount: 123.45,
  payment_currency: "INR",
  payment_time: "2026-12-01T10:00:00Z",
};

describe("Cashfree trust boundary", () => {
  it("requires explicit environment and approval and refuses stale credential setup", () => {
    const values: Record<string, string> = {
      CASHFREE_PAYMENTS_ENABLED: "true",
      CASHFREE_ENV: "sandbox",
      CASHFREE_APP_ID: "test-app-id",
      CASHFREE_CLIENT_SECRET: "test-secret",
    };
    expect(cashfreeConfig((name) => values[name])).toBeNull();
    values.CASHFREE_SANDBOX_ROTATION_CONFIRMED = "true";
    expect(cashfreeConfig((name) => values[name])?.baseUrl).toBe("https://sandbox.cashfree.com/pg");
    values.CASHFREE_ENV = "production";
    expect(cashfreeConfig((name) => values[name])).toBeNull();
  });
  it("matches integer paise and reconciles successful, pending, failed, cancelled and expired payments", () => {
    expect(paise(123.45)).toBe(12345);
    expect(paise("123.450")).toBeNull();
    expect(paymentEvidence(active, [], expected).state).toBe("processing");
    expect(
      paymentEvidence(active, [{ ...payment, payment_status: "PENDING" }], expected).state,
    ).toBe("pending");
    expect(
      paymentEvidence(active, [{ ...payment, payment_status: "FAILED" }], expected).state,
    ).toBe("failed");
    expect(
      paymentEvidence(active, [{ ...payment, payment_status: "USER_DROPPED" }], expected).state,
    ).toBe("cancelled");
    expect(
      paymentEvidence(
        { ...active, order_status: "EXPIRED" },
        [{ ...payment, payment_status: "FAILED" }],
        expected,
      ).state,
    ).toBe("expired");
    expect(
      paymentEvidence(
        active,
        [
          { ...payment, payment_status: "FAILED" },
          { ...payment, payment_status: "SUCCESS" },
        ],
        expected,
      ),
    ).toEqual({ state: "paid", paymentId: payment.cf_payment_id });
    expect(() =>
      paymentEvidence(
        active,
        [{ ...payment, payment_status: "SUCCESS", payment_amount: 123.46 }],
        expected,
      ),
    ).toThrow();
    expect(() => paymentEvidence({ ...active, order_status: "PAID" }, [], expected)).toThrow();
  });
  it("verifies the exact webhook body and rejects changed and stale requests", async () => {
    const now = Date.parse("2026-12-01T12:00:00Z");
    const timestamp = String(now);
    const secret = "fixture-secret";
    const raw = '{ "amount": 123.45 }';
    const signature = createHmac("sha256", secret)
      .update(timestamp + raw)
      .digest("base64");
    const encode = (value: string) => new TextEncoder().encode(value);
    await expect(
      verifyWebhookSignature(encode(raw), timestamp, signature, secret, now),
    ).resolves.toBe(true);
    await expect(
      verifyWebhookSignature(encode('{"amount":123.45}'), timestamp, signature, secret, now),
    ).resolves.toBe(false);
    await expect(
      verifyWebhookSignature(encode(raw), timestamp, signature, secret, now + 301_000),
    ).resolves.toBe(false);
  });
});
