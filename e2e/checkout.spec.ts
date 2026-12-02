import { test, expect, type Page } from "@playwright/test";
import { mockAuth, seedSession } from "./auth-fixture";

const packageId = "e8010000-0000-4000-8000-000000000001";
const orderId = "LP-00000000000040008000000000000001";
const slug = "esp32-smart-irrigation-controller";
const checkoutReturn = "/checkout/return?order=" + orderId;

test.setTimeout(75_000);
test.beforeEach(async ({ page }) => {
  await page.route("https://**", (route) => route.abort());
});

async function cart(page: Page, hardware = false) {
  await page.addInitScript(
    ({ packageId, slug, hardware }) => {
      if (sessionStorage.getItem("checkout-cart-initialized")) return;
      sessionStorage.setItem("checkout-cart-initialized", "yes");
      localStorage.setItem(
        "levup-cart-preview",
        JSON.stringify([
          {
            slug,
            title: "ESP32 Smart Irrigation Controller",
            addedAt: "2026-12-01T10:00:00Z",
            configuration: {
              packageId,
              packageName: "Elite",
              packagePrice: 79999,
              deliveryMethod: hardware ? "hybrid" : "digital",
              deliveryFeePaise: hardware ? 19900 : 0,
            },
          },
        ]),
      );
    },
    { packageId, slug, hardware },
  );
}
function sampleQuote(hardware = false, pin?: string | null) {
  return {
    items: [
      {
        projectId: "PRJ-IRR-01",
        projectSlug: slug,
        projectTitle: "ESP32 Smart Irrigation Controller",
        packageId,
        packageName: "Elite",
        deliveryMethod: hardware ? "hybrid" : "digital",
        deliveryMethodLabel: hardware ? "Digital + Hardware kit" : "Digital deliverables",
        deliveryEstimate: hardware
          ? "Estimated dispatch in 3 business days"
          : "Digital access after confirmation",
        requiresShippingAddress: hardware,
        quantity: 1,
        unitPricePaise: 79999,
        deliveryFeePaise: hardware ? 19900 : 0,
        taxPaise: 0,
        lineTotalPaise: hardware ? 99899 : 79999,
      },
    ],
    currency: "INR",
    editionPaise: 79999,
    hardwarePaise: hardware ? 19900 : 0,
    shippingPaise: hardware ? 12000 : 0,
    shippingTaxPaise: 0,
    taxPaise: 0,
    taxMode: "not_charged",
    taxBps: 0,
    totalPaise: hardware ? 111899 : 79999,
    requiresShipping: hardware,
    serviceable: !hardware || pin === "411001",
  };
}
async function mockQuote(page: Page, hardware = false) {
  await page.route("**/functions/v1/commerce/quote", async (route) => {
    const payload = route.request().postDataJSON();
    await route.fulfill({
      json: { quote: sampleQuote(hardware, payload.pin), paymentsEnabled: true, mode: "sandbox" },
    });
  });
}
async function signInFixture(page: Page) {
  await mockAuth(page);
  await seedSession(page);
  await page.route("**/__auth-fixture/rest/v1/**", (route) =>
    route.fulfill({
      json: route.request().url().includes("customer_addresses")
        ? []
        : { full_name: "Sample Student", phone_number: "9876500000" },
    }),
  );
}

test("empty cart recovers to projects and an empty checkout cannot pay", async ({ page }) => {
  await page.goto("/cart", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("heading", { name: "Your shopping cart", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Your cart is currently empty")).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore Projects" })).toHaveAttribute(
    "href",
    "/projects",
  );
  await page.goto("/checkout", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByText("Choose an eligible project in your cart to continue."),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Return to cart" })).toHaveAttribute("href", "/cart");
});

test("sign-in keeps the existing checkout destination", async ({ page }) => {
  await cart(page);
  await page.goto("/checkout", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("link", { name: "Sign in", exact: true }).last()).toHaveAttribute(
    "href",
    "/login?next=%2Fcheckout",
  );
});

test("digital checkout retains exact amounts and routes a saved order to verified success", async ({
  page,
}) => {
  await cart(page);
  await signInFixture(page);
  await mockQuote(page);
  await page.route("**/functions/v1/commerce/start", async (route) => {
    const payload = route.request().postDataJSON();
    expect(payload.items).toEqual([{ projectSlug: slug, packageId, deliveryMethod: "digital" }]);
    expect(payload.shipping).toBeNull();
    expect(payload.reviewedQuote.totalPaise).toBe(79999);
    await route.fulfill({ json: { orderId, existing: true } });
  });
  await page.route("**/functions/v1/commerce/status", (route) =>
    route.fulfill({
      json: {
        orderId,
        state: "paid",
        mode: "sandbox",
        quote: sampleQuote(),
        canResume: false,
        hasReceipt: true,
        fulfillment: null,
      },
    }),
  );
  await page.goto("/cart", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("link", { name: "Edit configuration" })).toHaveAttribute(
    "href",
    "/projects/" + slug + "?edit=cart#project-packages",
  );
  await page.getByRole("link", { name: "Proceed to checkout" }).click();
  await expect(page.getByRole("heading", { name: "Shipping address" })).toHaveCount(0);
  await page.getByLabel("Full name").fill("Sample Student");
  await page.getByLabel("Mobile number").fill("9876500000");
  await page.getByRole("button", { name: /Pay .*799\.99 with Cashfree/ }).click();
  await expect(page).toHaveURL(checkoutReturn);
  await expect(page.getByRole("heading", { name: "Order confirmed" })).toBeVisible();
  await expect(page.getByRole("link", { name: "View order" })).toHaveAttribute(
    "href",
    "/dashboard/orders?order=" + orderId,
  );
  await expect(page.getByRole("button", { name: "Download receipt" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to purchased projects" })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => JSON.parse(localStorage.getItem("levup-cart-preview") ?? "[]").length),
    )
    .toBe(0);
});

test("hardware requires a serviceable shipping PIN and checkout fits seven viewports", async ({
  page,
}) => {
  await cart(page, true);
  await signInFixture(page);
  await mockQuote(page, true);
  await page.goto("/checkout", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Shipping address" })).toBeVisible();
  const pay = page.getByRole("button", { name: /Pay .*with Cashfree/ });
  await expect(pay).toBeDisabled();
  await page.getByLabel("Postal PIN").fill("500001");
  await expect(
    page.getByText("Delivery is unavailable to this PIN. Try another address."),
  ).toBeVisible();
  await expect(pay).toBeDisabled();
  await page.getByLabel("Postal PIN").fill("411001");
  await expect(page.getByText("Delivery available to this PIN")).toBeVisible();
  await expect(pay).toBeEnabled();
  await expect(page.getByLabel("Address line 1")).toHaveAttribute("required", "");
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1366, 768],
    [1024, 640],
    [768, 1024],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByText("Total payable")).toBeVisible();
  }
});

test("payment outcomes use different recovery actions and pending cannot retry", async ({
  page,
}) => {
  await signInFixture(page);
  let state = "pending";
  await page.route("**/functions/v1/commerce/status", (route) =>
    route.fulfill({
      json: {
        orderId,
        state,
        mode: "sandbox",
        quote: sampleQuote(),
        canResume: state !== "pending",
        hasReceipt: false,
        fulfillment: null,
      },
    }),
  );
  await page.goto(checkoutReturn, { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Payment pending" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry payment" })).toHaveCount(0);
  for (const [next, title, action] of [
    ["failed", "Payment failed", "Retry payment"],
    ["cancelled", "Payment cancelled", "Return to Cashfree"],
    ["expired", "Payment session expired", "Start a new payment session"],
  ]) {
    state = next;
    await page.getByRole("button", { name: "Check status" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByRole("button", { name: action })).toBeVisible();
  }
});
