import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { ResourceSummary } from "../src/resources/model";

const starter = JSON.parse(
  readFileSync(new URL("../src/resources/starter-content.json", import.meta.url), "utf8"),
) as Array<ResourceSummary & { body: string }>;

test.beforeEach(async ({ page }) => {
  await page.route("**/rest/v1/knowledge_entries?**", (route) => {
    const slug = new URL(route.request().url()).searchParams.get("slug");
    if (slug?.startsWith("in.")) return route.fulfill({ json: starter });
    const entry = starter.find((row) => "eq." + row.slug === slug);
    return route.fulfill({
      json: entry
        ? [{ ...entry, id: "11111111-1111-4111-8111-111111111111", published: true }]
        : [],
    });
  });
});

test("hub fits narrow screens, opens FAQs by keyboard, and routes to a guide", async ({ page }) => {
  const guide = starter.find(({ slug }) => slug === "sensor-integration")!;
  await page.route("**/rest/v1/rpc/search_knowledge", (route) => route.fulfill({ json: [] }));
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/resources");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Resources & Support");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await page.setViewportSize({ width: 390, height: 800 });
  const faq = page.locator("summary").filter({ hasText: "File access" });
  await faq.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByText("Find digital deliverables and resolve missing file access."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Read guide: Sensor integration and setup guide" }).click();
  await expect(page).toHaveURL(/\/resources\/guides\/sensor-integration$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(guide.title);
});

test("search and discipline filters submit to the database and preserve pagination", async ({
  page,
}) => {
  const guide = starter.find(({ slug }) => slug === "sensor-integration")!;
  const requests: Array<Record<string, unknown>> = [];
  await page.route("**/rest/v1/rpc/search_knowledge", (route) => {
    const body = route.request().postDataJSON();
    requests.push(body);
    return route.fulfill({
      json:
        body.page_number === 1
          ? Array.from({ length: 13 }, (_, i) => ({
              ...guide,
              slug: "sensor-" + i,
              title: "Sensor guide " + i,
            }))
          : [guide],
    });
  });
  await page.goto("/resources");
  await page
    .getByRole("searchbox", { name: "Search guides, documentation, or help topics" })
    .fill("sensor");
  await page.getByRole("main").getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Search results" })).toBeVisible();
  await page.getByRole("link", { name: "Next page" }).click();
  await expect(
    page.getByRole("link", { name: /Sensor integration and setup guide/ }).first(),
  ).toBeVisible();
  await expect.poll(() => requests.at(-1)?.page_number).toBe(2);
  await page.getByRole("link", { name: "Hardware guides", exact: true }).click();
  await expect(page).toHaveURL(/\/resources\/guides\?discipline=hardware$/);
  await expect
    .poll(() => requests.at(-1))
    .toMatchObject({ entry_kind: "guide", entry_discipline: "hardware", page_number: 1 });
  await page.getByRole("main").getByLabel("Discipline").selectOption("software");
  await page.getByRole("main").getByRole("button", { name: "Search", exact: true }).click();
  await expect.poll(() => requests.at(-1)?.entry_discipline).toBe("software");
});

test("ticket detail requires sign-in and preserves the return destination", async ({ page }) => {
  const path = "/account/support/tickets/22222222-2222-4222-8222-222222222222";
  await page.goto(path);
  await expect(page).toHaveURL(/\/login\?next=/);
  expect(new URL(page.url()).searchParams.get("next")).toBe(path);
});
