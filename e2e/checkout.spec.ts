import { test, expect, type Page } from "@playwright/test";
import { mockAuth, seedSession } from "./auth-fixture";

const packageId = "e8010000-0000-4000-8000-000000000001";
const orderId = "LP-00000000000040008000000000000001";
const slug = "esp32-smart-irrigation-controller";
const checkoutReturn = "/checkout/return?order=" + orderId;
const viewports = [
  [320, 568],
  [375, 667],
  [390, 844],
  [768, 1024],
  [1024, 640],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
];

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

async function captureLayout(page: Page, name: string, fullPage = false) {
  const path = test.info().outputPath(name + ".png");
  await page.screenshot({ path, fullPage, animations: "disabled" });
  await test.info().attach(name, { path, contentType: "image/png" });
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
        paidAt: "2026-12-01T12:00:00Z",
        hasDigitalAccess: true,
        fulfillment: null,
      },
    }),
  );
  await page.route("**/functions/v1/commerce/receipt", (route) => {
    expect(route.request().postDataJSON()).toEqual({ orderId });
    return route.fulfill({ contentType: "application/pdf", body: "%PDF-1.7\n" });
  });
  await page.goto("/cart", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("link", { name: "Edit configuration" })).toHaveAttribute(
    "href",
    "/projects/" + slug + "?edit=cart#project-packages",
  );
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByRole("link", { name: "Proceed to checkout" })).toBeVisible();
  }
  await captureLayout(page, "cart-desktop");
  await page.getByRole("link", { name: "Proceed to checkout" }).click();
  await expect(page.getByRole("heading", { name: "Shipping address" })).toHaveCount(0);
  await page.getByLabel("Full name").fill("Updated Sample Student");
  await page.getByLabel("Mobile number").fill("9876500000");
  await page.goBack({ waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Your shopping cart" })).toBeVisible();
  await page.goForward({ waitUntil: "domcontentloaded" });
  await expect(page.getByLabel("Full name")).toHaveValue("Updated Sample Student");
  await expect(
    page.getByRole("navigation", { name: "Checkout progress" }).locator('[aria-current="step"]'),
  ).toHaveText("Details");
  await page.getByRole("button", { name: /Pay .*799\.99 with Cashfree/ }).click();
  await expect(page).toHaveURL(checkoutReturn);
  await expect(page.getByRole("heading", { name: "Order confirmed" })).toBeVisible();
  await expect(page.getByRole("link", { name: "View order" })).toHaveAttribute(
    "href",
    "/dashboard/orders?order=" + orderId,
  );
  await expect(page.getByRole("button", { name: "Download receipt" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Access Purchased Project" })).toBeVisible();
  await expect(page.getByText("Cashfree sandbox order · Test payment")).toBeVisible();
  await expect(page.locator("time")).toHaveAttribute("datetime", "2026-12-01T12:00:00.000Z");
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByText("Total paid", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Download receipt" })).toBeVisible();
    if (width === 390 || width === 1440) {
      await captureLayout(page, "confirmation-" + width, width === 390);
    }
  }
  const receipt = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download receipt" }).click();
  expect((await receipt).suggestedFilename()).toBe("LevUp-receipt-" + orderId + ".pdf");
  await expect
    .poll(() =>
      page.evaluate(() => JSON.parse(localStorage.getItem("levup-cart-preview") ?? "[]").length),
    )
    .toBe(0);
  await page.route(
    (url) => url.pathname.endsWith("/rest/v1/orders"),
    (route) =>
      route.fulfill({
        json: [
          {
            id: orderId,
            status: "paid",
            total_paise: 79999,
            currency: "INR",
            created_at: "2026-12-01T12:00:00Z",
            order_items: [
              {
                id: packageId,
                project_id: "PRJ-IRR-01",
                package_name: "Elite",
                projects: { title: "ESP32 Smart Irrigation Controller", slug },
              },
            ],
          },
        ],
      }),
  );
  await page.route(
    (url) => url.pathname.endsWith("/rest/v1/deliverable_entitlements"),
    (route) =>
      route.fulfill({
        json: [
          {
            id: "entitlement-fixture",
            order_id: orderId,
            catalog_file_id: packageId,
            file_name: "Assembly guide",
          },
        ],
      }),
  );
  await page.route("**/functions/v1/project-files", (route) => {
    expect(route.request().postDataJSON()).toEqual({ target: packageId });
    return route.fulfill({ json: { url: "http://localhost:8461/synthetic-file.zip" } });
  });
  await page.route("**/synthetic-file.zip", (route) =>
    route.fulfill({
      headers: { "content-disposition": "attachment; filename=synthetic-file.zip" },
      body: "fixture",
    }),
  );
  await page.getByRole("link", { name: "Access Purchased Project" }).click();
  await expect(page.getByRole("heading", { name: "My projects", exact: true })).toBeVisible();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download Assembly guide" }).click();
  expect((await file).suggestedFilename()).toBe("synthetic-file.zip");
});

test("checkout passes the sandbox session to Cashfree and checks the returned order", async ({
  page,
}) => {
  await cart(page);
  await signInFixture(page);
  await mockQuote(page);
  await page.route("https://sdk.cashfree.com/js/v3/cashfree.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
        window.Cashfree = ({ mode }) => ({
          checkout: ({ paymentSessionId, redirectTarget }) => {
            sessionStorage.setItem("cashfree-handoff", JSON.stringify({ mode, paymentSessionId, redirectTarget }));
            window.location.assign(${JSON.stringify(checkoutReturn)});
            return Promise.resolve();
          }
        });
      `,
    }),
  );
  await page.route("**/functions/v1/commerce/start", (route) =>
    route.fulfill({ json: { orderId, mode: "sandbox", sessionId: "session_synthetic" } }),
  );
  await page.route("**/functions/v1/commerce/status", (route) =>
    route.fulfill({
      json: {
        orderId,
        state: "pending",
        mode: "sandbox",
        quote: sampleQuote(),
        canResume: false,
        hasReceipt: false,
        fulfillment: null,
      },
    }),
  );
  await page.goto("/checkout", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Full name").fill("Sample Student");
  await page.getByLabel("Mobile number").fill("9876500000");
  const pay = page.getByRole("button", { name: /Pay .* with Cashfree/ });
  await expect(pay).toBeEnabled();
  await pay.focus();
  await expect(pay).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Payment pending" })).toBeVisible();
  const handoff = await page.evaluate(() => sessionStorage.getItem("cashfree-handoff"));
  expect(JSON.parse(handoff ?? "null")).toEqual({
    mode: "sandbox",
    paymentSessionId: "session_synthetic",
    redirectTarget: "_self",
  });
  await expect(page.getByRole("heading", { name: "Order confirmed" })).toHaveCount(0);
});

test("hardware requires a serviceable shipping PIN and checkout fits eight viewports", async ({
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
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByText("Total payable")).toBeVisible();
    await expect(pay).toBeEnabled();
    if (width === 390 || width === 1440) {
      await captureLayout(page, "checkout-" + width, true);
    }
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
  await expect(
    page
      .getByRole("status")
      .filter({ has: page.getByRole("heading", { name: "Payment pending" }) }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry payment" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Access Purchased Project" })).toHaveCount(0);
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

test("paid hardware shows delivery first and a missing entitlement does not offer file access", async ({
  page,
}) => {
  await signInFixture(page);
  await page.route("**/functions/v1/commerce/status", (route) =>
    route.fulfill({
      json: {
        orderId,
        state: "paid",
        mode: "sandbox",
        quote: sampleQuote(true, "411001"),
        hasDigitalAccess: false,
        canResume: false,
        hasReceipt: false,
        fulfillment: { status: "awaiting_dispatch", tracking_reference: null, dispatched_at: null },
      },
    }),
  );
  await page.goto(checkoutReturn, { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "Order confirmed" })).toBeVisible();
  await expect(page.getByText("Awaiting dispatch")).toBeVisible();
  await expect(page.getByText(/File access is pending/)).toBeVisible();
  await expect(page.getByRole("link", { name: "View order" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Access (Purchased Project|project files)/ }),
  ).toHaveCount(0);
});
