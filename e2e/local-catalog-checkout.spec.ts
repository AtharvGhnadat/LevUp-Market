import { expect, test } from "@playwright/test";
import { mockCatalog } from "./catalog-fixture";

test("localhost catalog fallback supports a complete test order without payment", async ({
  page,
}) => {
  test.skip(process.env.LEVUP_LOCAL_CATALOG !== "true", "Run with the localhost catalog enabled.");
  await mockCatalog(page, []);
  await page.route("https://images.unsplash.com/**", (route) => route.abort());
  const paymentRequests: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/payments/")) paymentRequests.push(path);
  });

  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/projects?page=3");
  const catalog = page.getByRole("region", { name: "Project catalog" });
  await expect(catalog.getByRole("status")).toHaveText("18 projects");
  await catalog.getByRole("link", { name: "View packages for LoRaWAN Weather Station" }).click();
  await expect(page.getByRole("heading", { name: "LoRaWAN Weather Station" })).toBeVisible();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();
  await page.getByRole("link", { name: "View cart" }).click();
  await expect(page.getByRole("heading", { name: "Test cart summary" })).toBeVisible();
  await page.getByRole("link", { name: "Proceed to Test Checkout" }).click();
  await expect(page.getByRole("heading", { name: "Test checkout" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Test order items" })).toContainText("₹5,499");
  await page.getByRole("button", { name: "Place test order" }).click();
  await expect(page.getByRole("heading", { name: "Test order placed" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Cart, 0 items" })).toBeVisible();
  const reference = await page.getByText(/^TEST-/).innerText();
  await page.reload();
  await expect(page.getByText(reference)).toBeVisible();
  expect(paymentRequests).toEqual([]);
});
