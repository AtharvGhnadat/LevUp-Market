import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { HelpTopic, ResourceSummary } from "../src/resources/model";
import { fixtureEmail, fixturePassword, mockAuth } from "./auth-fixture";
import { customerId, workspaceFixture } from "./workspace-fixture";
import { assumeCustomer } from "../test-support/customer-database";

const starter = JSON.parse(
  readFileSync(new URL("../src/resources/starter-content.json", import.meta.url), "utf8"),
) as Array<ResourceSummary & { body: string; help_topic?: HelpTopic }>;
const suggestUrl = "**/rest/v1/rpc/suggest_knowledge";
const searchUrl = "**/rest/v1/rpc/search_knowledge";
const knowledgeUrl = "**/rest/v1/knowledge_entries?**";
const seeded = starter.map((entry, index) => ({
  ...entry,
  id: "11111111-1111-4111-8111-" + String(index + 1).padStart(12, "0"),
  published: true,
}));
const editorial = [
  "choose-an-engineering-project",
  "accessing-project-files",
  "hardware-setup-checklist",
].map((slug) => seeded.find((row) => row.slug === slug)!);
const sensor = starter.find(({ slug }) => slug === "sensor-integration")!;
const setup = starter.find(({ slug }) => slug === "development-environment")!;
const hubInput = (page: Page) =>
  page.getByRole("combobox", { name: "Search guides, documentation, or help topics" });
const timeOrigin = (page: Page) => page.evaluate(() => performance.timeOrigin);
const navigationCards = (page: Page) =>
  page.getByRole("region", { name: "What can we help you with?" });
const popularResources = (page: Page) => page.getByRole("region", { name: "Popular resources" });
const orderSupport = (page: Page) =>
  page.getByRole("complementary", { name: "Need help with an order?" });
const disciplineCards = (page: Page) =>
  page.getByRole("region", { name: "Browse by Project Discipline" });
const disciplineSelect = (page: Page) =>
  page.getByRole("main").getByRole("combobox", { name: "Discipline", exact: true });
const faqSection = (page: Page) => page.getByRole("region", { name: "Frequently asked questions" });
const featuredSection = (page: Page) =>
  page.getByRole("region", { name: "Featured technical guides" });
const featuredSlugs = ["sensor-integration", "development-environment", "integrate-a-hybrid-build"];

async function mockKnowledge(page: Page) {
  await page.route(knowledgeUrl, (route) => {
    const params = new URL(route.request().url()).searchParams;
    const topics = params.get("help_topic");
    if (topics)
      return route.fulfill({
        json: seeded.filter(
          (row) =>
            row.kind === "help" &&
            topics
              .slice(4, -1)
              .split(",")
              .includes(row.help_topic ?? ""),
        ),
      });
    if (params.has("or")) return route.fulfill({ json: [...editorial].reverse() });
    const slug = params.get("slug");
    if (
      !slug &&
      (params.get("kind") === "eq.guide" ||
        params.get("kind") === "eq.doc" ||
        params.get("kind") === "eq.help") &&
      !params.has("limit")
    ) {
      const targetKind = params.get("kind")!.slice(3);
      return route.fulfill({ json: seeded.filter((row) => row.kind === targetKind) });
    }
    if (slug?.startsWith("in."))
      return route.fulfill({
        json: seeded.filter((row) => slug.slice(4, -1).split(",").includes(row.slug)),
      });
    const entry = seeded.find((row) => "eq." + row.slug === slug);
    return route.fulfill({ json: entry ? [entry] : [] });
  });
}

test.beforeEach(async ({ page }) => {
  await mockKnowledge(page);
});

test("the loading Resources route reserves viewport space for the footer", async ({ page }) => {
  const { promise, resolve } = Promise.withResolvers<void>();
  await page.route(/\/src\/pages\/ResourcePage\.tsx(?:\?|$)/, async (route) => {
    await promise;
    await route.continue();
  });
  await page.goto("/resources", { waitUntil: "commit" });
  try {
    const loading = page.getByRole("status").filter({ hasText: "Loading page content…" });
    await expect(loading.locator(".loading-placeholder").first()).toBeVisible();
    const footerTop = await page
      .getByRole("contentinfo")
      .evaluate((footer) => footer.getBoundingClientRect().top - innerHeight);
    expect(footerTop).toBeGreaterThanOrEqual(0);
  } finally {
    resolve();
  }
  await expect(page.getByRole("heading", { name: "Resources & Support" })).toBeVisible();
});

test("final support CTA and shared footer reach the canonical Resources routes without reloads", async ({
  page,
}) => {
  await page.route(searchUrl, (route) => route.fulfill({ json: [] }));
  await page.goto("/resources");
  const origin = await timeOrigin(page);
  const footer = page.getByRole("contentinfo");
  const panel = page.getByRole("complementary", { name: "Still need assistance?" });
  await expect(footer).toHaveCount(1);
  await expect(panel.getByRole("heading")).toBeVisible();
  await expect(panel.getByText(/custom development enquiries/)).toBeVisible();
  const support = panel.getByRole("link", { name: "Contact Support" });
  await support.focus();
  await expect(support).toBeFocused();
  await expect(support).toHaveCSS("outline-width", "2px");
  await support.press("Enter");
  await expect(page).toHaveURL(/\/resources\/support$/);
  await expect(page.getByRole("link", { name: "Sign in to open a ticket" })).toHaveAttribute(
    "href",
    /\/login\?next=%2Fresources%2Fsupport/,
  );
  for (const [label, path, heading] of [
    ["Resources Hub", "/resources", "Resources & Support"],
    ["Project Guides", "/resources/guides", "Project Guides"],
    ["Documentation", "/resources/docs", "Documentation"],
    ["Help Center", "/resources/help", "Help Center"],
    ["Contact Support", "/resources/support", "Contact Support"],
  ]) {
    const link = footer.getByRole("link", { name: label, exact: true });
    await expect(link).toHaveAttribute("href", path);
    await link.click();
    await expect(page).toHaveURL(new URL(path, page.url()).href);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    expect(await timeOrigin(page)).toBe(origin);
  }
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Help Center");
  await footer.getByRole("link", { name: "Back to top" }).click();
  await expect(page.locator("#page-top")).toBeFocused();
});

test("the shared footer destinations resolve and unavailable policies are explicit", async ({
  page,
}) => {
  await page.goto("/resources", { waitUntil: "domcontentloaded" });
  const footer = page.getByRole("contentinfo");
  for (const [label, path, target] of [
    ["LevUp Projects home", "/", "#main h1"],
    ["All Projects", "/projects", "#main h1"],
    ["Project Categories", "/#categories", "#categories"],
    ["Custom Development", "/custom-project", "#main h1"],
    ["How It Works", "/#how-it-works", "#how-it-works"],
    ["About LevUp", "/about", "#main h1"],
    ["Terms of Service", "/terms", "#main h1"],
    ["Privacy Policy", "/privacy", "#main h1"],
    ["Refund Policy", "/refund-policy", "#main h1"],
  ]) {
    await expect(footer.getByRole("link", { name: label, exact: true })).toHaveAttribute(
      "href",
      path,
    );
    await footer.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new URL(path, page.url()).href);
    await expect(page.locator(target).first()).toBeVisible();
    if (["/terms", "/privacy", "/refund-policy"].includes(path))
      await expect(page.getByRole("main").getByText(/is not published yet/)).toBeVisible();
    await page.goto("/resources", { waitUntil: "domcontentloaded" });
  }
});

test("Resources reflows at short heights and enlarged text with three initial knowledge reads", async ({
  page,
}) => {
  const reads: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.endsWith("/rest/v1/knowledge_entries"))
      reads.push(request.url());
  });
  await page.goto("/resources");
  await expect(featuredSection(page).getByRole("link")).toHaveCount(3);
  await expect(faqSection(page).getByRole("button").first()).toBeVisible();
  await expect(popularResources(page).getByRole("link")).toHaveCount(3);
  expect(reads).toHaveLength(3);
  expect(new Set(reads).size).toBe(3);
  const hub = page.locator("main article").first();
  const sharedFooter = page.getByRole("contentinfo");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height, zoom] of [
    [320, 520, 100],
    [390, 640, 100],
    [768, 600, 100],
    [1024, 560, 100],
    [1440, 720, 100],
    [1920, 900, 100],
    [390, 520, 200],
    [1440, 650, 200],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size + "%";
    }, zoom);
    // The shared desktop header has a separate text-only zoom limitation.
    if (zoom === 100 || width === 390) {
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
    }
    for (const section of [hub, sharedFooter]) {
      expect(
        await section.evaluate((element) => element.scrollWidth - element.clientWidth),
        `Section overflow at ${width}px and ${zoom}% text size`,
      ).toBeLessThanOrEqual(0);
    }
    const panel = page.getByRole("complementary", { name: "Still need assistance?" });
    const button = panel.getByRole("link", { name: "Contact Support" });
    await button.scrollIntoViewIfNeeded();
    const outer = (await panel.boundingBox())!;
    const action = (await button.boundingBox())!;
    const footer = (await page.getByRole("contentinfo").boundingBox())!;
    expect(action.x).toBeGreaterThanOrEqual(outer.x);
    expect(action.x + action.width).toBeLessThanOrEqual(outer.x + outer.width);
    expect(action.height).toBeGreaterThanOrEqual(44);
    expect(outer.y + outer.height).toBeLessThanOrEqual(footer.y);
  }
  expect(reads).toHaveLength(3);
});

test("featured guides keep editorial order, stable thumbnails and keyboard article navigation", async ({
  page,
}) => {
  const entries = featuredSlugs.map((slug) => seeded.find((entry) => entry.slug === slug)!);
  const requests: URLSearchParams[] = [];
  await page.route(knowledgeUrl, (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.get("kind") !== "eq.guide" || !query.has("limit")) return route.fallback();
    requests.push(query);
    return route.fulfill({ json: [...entries].reverse() });
  });
  await page.route("**/projects/autonomous-line-follower-robot.jpg", (route) => route.abort());
  await page.route(searchUrl, (route) => route.fulfill({ json: [] }));
  await page.goto("/resources");
  const origin = await timeOrigin(page);
  const links = featuredSection(page).getByRole("link");
  await expect(links).toHaveCount(3);
  expect(requests[0].get("published")).toBe("eq.true");
  expect(requests[0].get("limit")).toBe("3");
  for (const [index, entry] of entries.entries()) {
    await expect(links.nth(index)).toHaveAccessibleName("Read guide: " + entry.title);
    await expect(links.nth(index)).toHaveAttribute("href", "/resources/guides/" + entry.slug);
  }
  const thumbnail = links.first().getByRole("img", { name: /Weather station circuit board/ });
  await thumbnail.scrollIntoViewIfNeeded();
  await expect
    .poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  await links.last().scrollIntoViewIfNeeded();
  await expect(links.last().locator("img")).toHaveCount(0);
  await expect(links.last().locator("svg.lucide-book-open")).toHaveCount(1);
  await expect(
    links.nth(1).getByRole("img", { name: "Laptop with code in an editor" }),
  ).toBeVisible();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    const ratios = await links.evaluateAll((rows) =>
      rows.map((row) => {
        const box = row.firstElementChild!.getBoundingClientRect();
        return box.width / box.height;
      }),
    );
    for (const ratio of ratios) expect(ratio).toBeCloseTo(16 / 9, 1);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  const first = links.first();
  await first.focus();
  await expect(first).toBeFocused();
  await expect(first).toHaveCSS("outline-width", "2px");
  await expect(first).toHaveCSS("transition-duration", "0s");
  await expect(first).toContainText("1 min read");
  await first.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(entries[0].title);
  await expect(page.locator("article header").getByText(/Guide · Hardware/)).toBeVisible();
  await expect(page.locator("article header").getByText(/1 min read/)).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { name: "Project Guides" }),
  ).toHaveAttribute("href", "/resources/guides?discipline=hardware");
  expect(await timeOrigin(page)).toBe(origin);
  await page.goBack();
  await expect(links).toHaveCount(3);
});

test("featured guide loading and error states recover without exposing drafts or broken destinations", async ({
  page,
}) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requests = 0;
  await page.route(knowledgeUrl, async (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (query.get("kind") !== "eq.guide" || !query.has("limit")) return route.fallback();
    if (++requests === 1) {
      await hold;
      return route.fulfill({ status: 400, json: { message: "Internal query details" } });
    }
    return route.fulfill({
      json: [{ ...seeded.find(({ slug }) => slug === "sensor-integration"), published: false }],
    });
  });
  try {
    await page.goto("/resources");
    const section = featuredSection(page);
    await expect(section.getByRole("status")).toHaveText("Loading featured guides…");
    release();
    await expect(section.getByRole("alert")).toContainText(
      "Featured guides are temporarily unavailable.",
    );
    await expect(section.getByText("Internal query details")).toHaveCount(0);
    await section.getByRole("button", { name: "Try again" }).click();
    await expect(section.getByRole("status")).toHaveText(
      "There are no published featured guides yet.",
    );
    await expect(section.getByRole("link", { name: /Read guide/ })).toHaveCount(0);
    for (const slug of ["guide-that-is-missing", "INVALID_SLUG"]) {
      await page.goto("/resources/guides/" + slug);
      await expect(
        page.getByRole("heading", { name: "Resource unavailable", exact: true }),
      ).toBeVisible();
    }
  } finally {
    release();
  }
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
  const faq = faqSection(page).getByRole("button", { name: "Accessing files after purchase" });
  await faq.focus();
  await page.keyboard.press("Enter");
  await expect(
    page
      .getByRole("region", { name: "Frequently asked questions" })
      .getByText(/^Sign in with the same account you used for the order/),
  ).toBeVisible();
  await page.getByRole("link", { name: "Read guide: Sensor integration and setup guide" }).click();
  await expect(page).toHaveURL(/\/resources\/guides\/sensor-integration$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(guide.title);
});

test("FAQ accordion supports independent expansion, safe long answers, filtering and article navigation", async ({
  page,
}) => {
  const title = "Accessing files after purchase";
  const requests: URLSearchParams[] = [];
  await page.route(knowledgeUrl, (route) => {
    const params = new URL(route.request().url()).searchParams;
    const topics = params.get("help_topic");
    if (!topics) return route.fallback();
    requests.push(params);
    return route.fulfill({
      json: seeded
        .filter(
          (row) =>
            row.kind === "help" &&
            topics
              .slice(4, -1)
              .split(",")
              .includes(row.help_topic ?? ""),
        )
        .map((row) =>
          row.title === title
            ? {
                ...row,
                body:
                  row.body +
                  "\n\n" +
                  "longreference".repeat(60) +
                  "\n\n<script>window.injected = true</script>",
              }
            : row,
        ),
    });
  });
  await page.route(searchUrl, (route) =>
    route.fulfill({ json: starter.filter(({ kind }) => kind === "help") }),
  );
  await page.goto("/resources");
  const origin = await timeOrigin(page);
  const faqs = faqSection(page);
  const list = faqs.getByRole("list");
  const first = faqs.getByRole("button", { name: title });
  await expect(first).toHaveAttribute("aria-expanded", "false");
  expect(requests[0].get("published")).toBe("eq.true");
  expect(requests[0].get("kind")).toBe("eq.help");
  expect(requests[0].get("order")).toBe("updated_at.desc,id.asc");
  const loadedRequests = requests.length;
  const panel = page.locator(
    "[id=" + JSON.stringify(await first.getAttribute("aria-controls")) + "]",
  );
  await expect(panel).toBeHidden();
  await first.focus();
  await page.keyboard.press("Space");
  await expect(first).toHaveAttribute("aria-expanded", "true");
  await expect(first).toBeFocused();
  await expect(
    panel.getByText("<script>window.injected = true</script>", { exact: true }),
  ).toBeVisible();
  await expect(panel.locator("script")).toHaveCount(0);
  const second = faqs.getByRole("button", { name: "Where can I check my delivery?" });
  await second.click();
  await expect(first).toHaveAttribute("aria-expanded", "true");
  await expect(second).toHaveAttribute("aria-expanded", "true");
  expect(requests).toHaveLength(loadedRequests);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    expect(
      await list.evaluate(
        (element) => getComputedStyle(element).gridTemplateColumns.split(" ").length,
      ),
    ).toBe(width < 768 ? 1 : 2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await first.press("Enter");
  await expect(panel).toBeHidden();
  const category = faqs.getByRole("combobox", { name: "FAQ category" });
  await expect(category.getByRole("option")).toHaveCount(7);
  await category.selectOption("files");
  await expect(page).toHaveURL(/\/resources\?faq=files$/);
  await expect(second).toHaveCount(0);
  await expect(first).toBeVisible();
  expect(requests.at(-1)?.get("help_topic")).toBe("in.(files)");
  await expect(faqs.getByRole("link", { name: "Browse Help Center" })).toHaveAttribute(
    "href",
    "/resources/help?topic=files",
  );
  await first.click();
  await faqs.getByRole("link", { name: "Read full answer: " + title }).click();
  await expect(page).toHaveURL(/\/resources\/help\/articles\/accessing-project-files$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  expect(await timeOrigin(page)).toBe(origin);
  await page.goBack();
  await expect(faqs).toBeVisible();
  await expect(category).toHaveValue("files");
  await faqs.getByRole("link", { name: "Browse Help Center" }).click();
  await expect(page).toHaveURL(/\/resources\/help\?topic=files$/);
  await expect(
    page.getByRole("main").getByRole("combobox", { name: "Topic", exact: true }),
  ).toHaveValue("files");
  expect(await timeOrigin(page)).toBe(origin);
});

test("FAQ loading, safe errors, retry and empty states stay accessible", async ({ page }) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requests = 0;
  await page.route(knowledgeUrl, async (route) => {
    if (!new URL(route.request().url()).searchParams.has("help_topic")) return route.fallback();
    if (++requests !== 1) return route.fulfill({ json: [] });
    await hold;
    return route.fulfill({ status: 400, json: { message: "Internal database details" } });
  });
  try {
    await page.goto("/resources");
    const faqs = faqSection(page);
    await expect(faqs.getByRole("status")).toHaveText("Loading frequently asked questions…");
    release();
    await expect(faqs.getByRole("alert")).toHaveText(
      /Frequently asked questions are temporarily unavailable/,
    );
    await expect(faqs.getByText("Internal database details")).toHaveCount(0);
    await faqs.getByRole("button", { name: "Try again" }).click();
    await expect(faqs.getByRole("status")).toContainText("There are no published FAQs yet.");
    await faqs.getByRole("combobox", { name: "FAQ category" }).selectOption("technical");
    await expect(faqs.getByRole("status")).toContainText(
      "There are no published answers in this category yet.",
    );
  } finally {
    release();
  }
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
  await page.route(suggestUrl, (route) => route.fulfill({ json: [] }));
  await hubInput(page).fill("sensor");
  const origin = await timeOrigin(page);
  await page.getByRole("main").getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Search results" })).toBeVisible();
  await page.getByRole("link", { name: "Next page" }).click();
  await expect(
    page.getByRole("link", { name: /Sensor integration and setup guide/ }).first(),
  ).toBeVisible();
  await expect.poll(() => requests.at(-1)?.page_number).toBe(2);
  expect(await timeOrigin(page)).toBe(origin);
  await page.getByRole("link", { name: "Hardware guides", exact: true }).click();
  await expect(page).toHaveURL(/\/resources\/guides\?discipline=hardware$/);
  await expect
    .poll(() => requests.at(-1))
    .toMatchObject({ entry_kind: "guide", entry_discipline: "hardware", page_number: 1 });
  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page).toHaveURL(/\/resources\/guides\?discipline=hardware&page=2$/);
  await expect
    .poll(() => requests.at(-1))
    .toMatchObject({ entry_kind: "guide", entry_discipline: "hardware", page_number: 2 });
  await disciplineSelect(page).selectOption("software");
  await page.getByRole("main").getByRole("button", { name: "Search", exact: true }).click();
  await expect
    .poll(() => requests.at(-1))
    .toMatchObject({ entry_kind: "guide", entry_discipline: "software", page_number: 1 });
  expect(await timeOrigin(page)).toBe(origin);
});

test("three project discipline cards stay aligned across screen sizes and support keyboard navigation", async ({
  page,
}) => {
  await page.route(searchUrl, (route) => route.fulfill({ json: [] }));
  await page.goto("/resources");
  const region = disciplineCards(page);
  const items = region.getByRole("listitem");
  await expect(items).toHaveCount(3);
  await expect(region.getByRole("heading", { level: 3 })).toHaveText([
    "Hardware",
    "Software",
    "Hybrid Hardware + Software",
  ]);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    const dimensions = await items.evaluateAll((cards) =>
      cards.map((element) => {
        const card = element.getBoundingClientRect();
        const visual = element.querySelector("svg[viewBox='0 0 120 82']")!.getBoundingClientRect();
        const description = element.querySelector("p")!;
        const body = description.getBoundingClientRect();
        const action = element.querySelector("a")!.getBoundingClientRect();
        return {
          x: card.x,
          y: card.y,
          width: card.width,
          height: card.height,
          visualWidth: visual.width,
          actionHeight: action.height,
          actionInset: card.bottom - action.bottom,
          fits:
            body.right <= visual.left &&
            visual.right <= card.right &&
            description.scrollHeight <= description.clientHeight &&
            action.right <= card.right,
        };
      }),
    );
    const first = dimensions[0];
    for (const [index, card] of dimensions.entries()) {
      expect(card.x + card.width).toBeLessThanOrEqual(width);
      expect(card.width).toBeCloseTo(first.width, 0);
      expect(card.visualWidth).toBeCloseTo(first.visualWidth, 0);
      expect(card.actionHeight).toBeGreaterThanOrEqual(44);
      expect(card.fits).toBe(true);
      if (width >= 1024) {
        expect(card.height).toBeCloseTo(first.height, 0);
        expect(card.y).toBeCloseTo(first.y, 0);
        expect(card.actionInset).toBeCloseTo(first.actionInset, 0);
      } else if (index) {
        expect(card.x).toBeCloseTo(first.x, 0);
        expect(card.y).toBeGreaterThan(dimensions[index - 1].y);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(items.first()).toHaveCSS("transition-duration", "0s");
  await orderSupport(page).getByRole("link", { name: "Track existing ticket" }).focus();
  await page.keyboard.press("Tab");
  const guides = region.getByRole("link", { name: "Hardware guides" });
  await expect(guides).toBeFocused();
  await expect
    .poll(() => guides.evaluate((element) => getComputedStyle(element, "::before").outlineWidth))
    .toBe("2px");
  await expect(guides).toHaveAccessibleDescription(/circuit design/);
  await page.keyboard.press("Tab");
  await expect(region.getByRole("link", { name: "Hardware documentation" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  const origin = await timeOrigin(page);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Project Guides");
  await expect(page).toHaveURL(/\/resources\/guides\?discipline=hardware$/);
  expect(await timeOrigin(page)).toBe(origin);
});

test("discipline cards open each real guide and documentation route with browser history", async ({
  page,
}) => {
  const requests: Array<Record<string, unknown>> = [];
  await page.route(searchUrl, (route) => {
    const body = route.request().postDataJSON();
    requests.push(body);
    return route.fulfill({
      json: starter.filter(
        (entry) => entry.kind === body.entry_kind && entry.discipline === body.entry_discipline,
      ),
    });
  });
  await page.goto("/resources");
  const origin = await timeOrigin(page);
  const cards = disciplineCards(page);
  for (const [label, discipline] of [
    ["Hardware", "hardware"],
    ["Software", "software"],
    ["Hybrid", "hybrid"],
  ]) {
    for (const [labelSuffix, slug, kind] of [
      ["guides", "guides", "guide"],
      ["documentation", "docs", "doc"],
    ]) {
      const entry = starter.find((row) => row.discipline === discipline && row.kind === kind)!;
      const link = cards.getByRole("link", { name: label + " " + labelSuffix, exact: true });
      const destination = "/resources/" + slug + "?discipline=" + discipline;
      await expect(link).toHaveAttribute("href", destination);
      await link.click();
      await expect(page).toHaveURL(new URL(destination, page.url()).href);
      await expect(disciplineSelect(page)).toHaveValue(discipline);
      await expect(
        page.getByRole("status").filter({ hasText: "Discipline " + label }),
      ).toBeVisible();
      await expect(
        page
          .getByRole("region", { name: "Resource results" })
          .getByRole("link")
          .filter({ hasText: entry.title }),
      ).toBeVisible();
      expect(requests.at(-1)).toMatchObject({
        entry_kind: kind,
        entry_discipline: discipline,
        page_number: 1,
      });
      await page.goBack();
      await expect(cards).toBeVisible();
      await page.goForward();
      await expect(disciplineSelect(page)).toHaveValue(discipline);
      await page.goBack();
    }
  }
  expect(await timeOrigin(page)).toBe(origin);
});

test("direct discipline filters survive refresh and handle loading, retry, empty and invalid filters", async ({
  page,
}) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requests: Array<Record<string, unknown>> = [];
  await page.route(searchUrl, async (route) => {
    requests.push(route.request().postDataJSON());
    if (requests.length > 1) return route.fulfill({ json: [] });
    await hold;
    return route.fulfill({ status: 503, json: { message: "Private database detail" } });
  });
  try {
    await page.goto("/resources/guides?q=assembly&discipline=hybrid");
    const main = page.getByRole("main");
    const results = main.getByRole("region", { name: "Resource results" });
    await expect(disciplineSelect(page)).toHaveValue("hybrid");
    await expect(results.getByRole("status")).toHaveText("Loading hybrid resources…");
    const loadingHeight = (await results.boundingBox())!.height;
    release();
    await expect(results.getByRole("alert")).toContainText(
      "Resources are temporarily unavailable.",
    );
    await expect(main.getByText("Private database detail")).toHaveCount(0);
    await results.getByRole("button", { name: "Try again" }).click();
    await expect(results.getByRole("status")).toContainText("No published hybrid resources match");
    expect((await results.boundingBox())!.height).toBe(loadingHeight);
    await page.reload();
    await expect(disciplineSelect(page)).toHaveValue("hybrid");
    await expect(results.getByRole("status")).toContainText("No published hybrid resources match");
    expect(requests.at(-1)).toMatchObject({ term: "assembly", entry_discipline: "hybrid" });
    const origin = await timeOrigin(page);
    await main.getByRole("link", { name: "Clear discipline filter" }).click();
    await expect(page).toHaveURL(/\/resources\/guides\?q=assembly$/);
    await expect(main.getByRole("combobox", { name: "Search guides", exact: true })).toBeFocused();
    await expect(disciplineSelect(page)).toHaveValue("");
    expect(await timeOrigin(page)).toBe(origin);

    await page.goto("/resources/guides?q=assembly&discipline=robotics&page=99");
    await expect(
      main.getByText("That discipline is unavailable. Showing all disciplines."),
    ).toBeVisible();
    await expect(disciplineSelect(page)).toHaveValue("");
    await expect
      .poll(() => requests.at(-1))
      .toMatchObject({
        term: "assembly",
        entry_discipline: null,
        page_number: 1,
      });
  } finally {
    release();
  }
});

test("desktop Resources is one direct link to the hub", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/about");
  const origin = await timeOrigin(page);
  const nav = page.getByRole("navigation", { name: "Primary", exact: true });
  const resources = nav.getByRole("link", { name: "Resources", exact: true });
  await expect(resources).toHaveAttribute("href", "/resources");
  await expect(resources).not.toHaveAttribute("aria-expanded");
  await expect(nav.getByRole("button", { name: "Resources", exact: true })).toHaveCount(0);
  await resources.click();
  await expect(page).toHaveURL(/\/resources$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Resources & Support");
  await expect(resources).toHaveAttribute("aria-current", "page");
  await navigationCards(page).getByRole("link", { name: "Contact Support Contact us" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact Support");
  await expect(resources).toHaveAttribute("aria-current", "location");
  expect(await timeOrigin(page)).toBe(origin);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Resources & Support");
});

test("resource navigation cards open all four destinations in the same document", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const kinds: string[] = [];
  await page.route(searchUrl, (route) => {
    const kind = route.request().postDataJSON().entry_kind;
    kinds.push(kind);
    return route.fulfill({ json: starter.filter((entry) => entry.kind === kind) });
  });
  await page.goto("/resources");
  const origin = await timeOrigin(page);
  const cards = navigationCards(page);
  await expect(cards.getByRole("listitem")).toHaveCount(4);
  await expect(cards.getByRole("link")).toHaveCount(4);

  for (const [name, slug, heading, kind] of [
    ["Project Guides Browse guides", "guides", "Project Guides", "guide"],
    ["Documentation View documentation", "docs", "Documentation", "doc"],
    ["Help Center Get help", "help", "Help Center", "help"],
    ["Contact Support Contact us", "support", "Contact Support", ""],
  ]) {
    const card = cards.getByRole("link", { name, exact: true });
    await expect(card).toHaveAttribute("href", "/resources/" + slug);
    await card.getByRole("heading").click();
    await expect(page).toHaveURL(new RegExp("/resources/" + slug + "$"));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    if (kind === "help") {
      await expect.poll(() => kinds.at(-1)).toBe("help");
      const firstTitle = starter.find((entry) => entry.kind === "help")!.title;
      const results = page.getByRole("region", { name: "Resource results" });
      const trigger = results.getByRole("button", { name: new RegExp(firstTitle) });
      await expect(trigger).toBeVisible();
      await trigger.click();
      await expect(
        results.getByRole("link", { name: `Read full article: ${firstTitle}` }),
      ).toBeVisible();
    } else if (kind) {
      await expect.poll(() => kinds.at(-1)).toBe(kind);
      await expect(
        page
          .getByRole("region", { name: "Resource results" })
          .getByRole("link", { name: starter.find((entry) => entry.kind === kind)!.title }),
      ).toBeVisible();
    } else {
      await expect(page.getByRole("link", { name: "Sign in to open a ticket" })).toBeVisible();
    }
    expect(await timeOrigin(page)).toBe(origin);
    await page.goBack();
    await expect(card).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("resource navigation cards have one named tab stop and fit each layout", async ({ page }) => {
  await page.goto("/resources");
  const cards = navigationCards(page);
  const list = cards.getByRole("list");
  const links = list.getByRole("link");
  await page.evaluate(() => document.fonts.ready.then(() => undefined));

  for (const [width, columns] of [
    [320, 1],
    [640, 2],
    [768, 2],
    [1024, 4],
    [1440, 4],
  ]) {
    await page.setViewportSize({ width, height: 850 });
    await expect
      .poll(() => list.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length))
      .toBe(columns);
    const bounds = await links.evaluateAll((elements) =>
      elements.map((element) => {
        const { left, top, right, bottom, height, width } = element.getBoundingClientRect();
        const content = Array.from(element.querySelectorAll("svg, h3, p, [id$='-action']"));
        const childrenFit = content.every((child) => {
          const rect = child.getBoundingClientRect();
          return (
            rect.left >= left &&
            rect.right <= right &&
            rect.top >= top &&
            rect.bottom <= bottom &&
            child.scrollWidth <= child.clientWidth
          );
        });
        const titleOffset = element.querySelector("h3")!.getBoundingClientRect().top - top;
        const actionOffset =
          bottom - element.querySelector("[id$='-action']")!.getBoundingClientRect().bottom;
        return { left, right, height, width, titleOffset, actionOffset, childrenFit };
      }),
    );
    expect(bounds).toHaveLength(4);
    for (const card of bounds) {
      expect(card.left).toBeGreaterThanOrEqual(0);
      expect(card.right).toBeLessThanOrEqual(width);
      expect(card.height).toBeGreaterThanOrEqual(44);
      expect(card.width).toBeCloseTo(bounds[0].width);
      expect(card.height).toBeCloseTo(bounds[0].height);
      expect(card.titleOffset).toBeCloseTo(bounds[0].titleOffset);
      expect(card.actionOffset).toBeCloseTo(bounds[0].actionOffset);
      expect(card.childrenFit).toBe(true);
    }
  }

  const firstCard = links.first();
  await expect(firstCard.getByRole("heading")).toHaveCSS("font-family", /Manrope/);
  await expect(firstCard.locator("p")).toHaveCSS("font-family", /IBM Plex Sans/);
  await expect(firstCard.locator("span[aria-hidden='true']")).toHaveCSS(
    "background-color",
    "rgb(229, 107, 63)",
  );
  await expect(links.first()).toHaveAccessibleDescription(
    "Step-by-step guides to help you choose, set up, and build engineering projects.",
  );

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(firstCard).toHaveCSS("transition-duration", "0s");
  await expect(firstCard).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await firstCard.hover();
  await expect(firstCard).not.toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.mouse.down();
  try {
    await expect(firstCard).toHaveCSS("background-color", "rgb(229, 231, 223)");
  } finally {
    await page.mouse.move(0, 0);
    await page.mouse.up();
  }

  const origin = await timeOrigin(page);
  await page.getByRole("link", { name: "Order support", exact: true }).focus();
  for (const card of await links.all()) {
    await page.keyboard.press("Tab");
    await expect(card).toBeFocused();
    await expect(card).toHaveCSS("outline-width", "2px");
    await expect(card).toHaveCSS("outline-style", "solid");
    await expect(card).toHaveCSS("outline-offset", "2px");
  }
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact Support");
  await expect(page.getByRole("main")).toBeFocused();
  expect(await timeOrigin(page)).toBe(origin);
});

test("popular resources load as three stable rows and open real articles by keyboard or pointer", async ({
  page,
}) => {
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  const requests: URLSearchParams[] = [];
  await page.route(knowledgeUrl, async (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (!params.has("or")) return route.fallback();
    requests.push(params);
    await hold;
    return route.fulfill({ json: [...editorial].reverse() });
  });
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/resources");
    const origin = await timeOrigin(page);
    const section = popularResources(page);
    const panel = orderSupport(page);
    await expect(section.getByRole("status")).toHaveText("Loading popular resources…");
    await expect(section.getByRole("link")).toHaveCount(0);
    const loadingBounds = await section.boundingBox();
    release();
    const links = section.getByRole("link");
    await expect(links).toHaveCount(3);
    expect((await section.boundingBox())!.height).toBe(loadingBounds!.height);
    expect(requests).toHaveLength(1);
    expect(requests[0].get("published")).toBe("eq.true");
    expect(requests[0].get("limit")).toBe("3");
    expect(requests[0].get("order")).toBe("updated_at.desc,id.asc");
    expect(requests[0].get("select")).toBe("id,kind,slug,title,summary,body,published");
    for (const [index, prefix] of [
      "/resources/guides",
      "/resources/help/articles",
      "/resources/docs/projects",
    ].entries()) {
      const entry = editorial[index];
      const row = links.nth(index);
      await expect(row).toHaveAccessibleName(entry.title);
      await expect(row).toHaveAttribute("href", prefix + "/" + entry.slug);
    }
    await expect(links.first()).toHaveAccessibleDescription(/Buying guide.*1 min read/);
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const listBounds = (await section.boundingBox())!;
      const panelBounds = (await panel.boundingBox())!;
      expect(panelBounds.x + panelBounds.width).toBeLessThanOrEqual(width);
      if (width < 1024)
        expect(panelBounds.y).toBeGreaterThanOrEqual(listBounds.y + listBounds.height);
      else expect(panelBounds.x).toBeGreaterThanOrEqual(listBounds.x + listBounds.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    }
    const lastCard = navigationCards(page).getByRole("link").last();
    await lastCard.focus();
    await page.keyboard.press("Tab");
    const first = links.first();
    await expect(first).toBeFocused();
    await expect(first).toHaveCSS("outline-width", "2px");
    await expect(first).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(editorial[0].title);
    expect(await timeOrigin(page)).toBe(origin);
    await page.goBack();
    await links.last().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(editorial[2].title);
    expect(await timeOrigin(page)).toBe(origin);
  } finally {
    release();
  }
});

test("popular resources backfill from recent publications and exclude invalid or unpublished rows", async ({
  page,
}) => {
  const title =
    "Configure irrigation controllers, test gateway firmware, and validate power budgets across distributed greenhouse sensors and autonomous field devices";
  const recent = {
    ...seeded.find((entry) => entry.slug === "sensor-integration")!,
    title,
    body: "Calibration ".repeat(441),
  };
  const missingContent = {
    ...seeded.find((entry) => entry.slug === "development-environment")!,
    body: null,
  };
  const calls: URLSearchParams[] = [];
  await page.route(knowledgeUrl, (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (!params.has("limit") || params.has("help_topic") || params.get("kind") === "eq.guide")
      return route.fallback();
    calls.push(params);
    return route.fulfill({
      json: params.has("or")
        ? [
            editorial[0],
            { ...editorial[1], published: false },
            { ...editorial[2], slug: "invalid/path" },
          ]
        : [recent, missingContent],
    });
  });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/resources");
  const list = popularResources(page);
  await expect(list.getByRole("link")).toHaveCount(3);
  expect(calls).toHaveLength(2);
  expect(calls[1].get("limit")).toBe("2");
  expect(calls[1].get("id")).toBe("not.in.(" + editorial[0].id + ")");
  expect(calls[1].get("published")).toBe("eq.true");
  expect(calls[1].get("order")).toBe("updated_at.desc,id.asc");
  await expect(list.getByRole("link").first()).toHaveAccessibleName(editorial[0].title);
  const recentLink = list.getByRole("link", { name: title, exact: true });
  await expect(recentLink).toHaveAccessibleDescription(/Guide.*3 min read/);
  await expect(list.getByRole("link", { name: missingContent.title })).not.toContainText(
    "min read",
  );
  await expect(list.getByText(editorial[1].title)).toHaveCount(0);
  await expect(list.getByText(editorial[2].title)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await recentLink.boundingBox())!.height).toBe(
    (await list.getByRole("link").first().boundingBox())!.height,
  );
});

test("popular resources recover from a redacted API error and show a useful empty state", async ({
  page,
}) => {
  let failed = false;
  await page.route(knowledgeUrl, (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (!params.has("limit") || params.has("help_topic") || params.get("kind") === "eq.guide")
      return route.fallback();
    if (!failed) {
      failed = true;
      return route.fulfill({ status: 400, json: { message: "Internal query detail" } });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto("/resources");
  const origin = await timeOrigin(page);
  const list = popularResources(page);
  await expect(list.getByRole("alert")).toHaveText(
    "Popular resources are temporarily unavailable.",
  );
  await expect(list.getByText("Internal query detail")).toHaveCount(0);
  await list.getByRole("button", { name: "Try again" }).click();
  await expect(list.getByRole("status")).toHaveText("No popular resources are available yet.");
  await expect(list.getByRole("link")).toHaveCount(0);
  expect(await timeOrigin(page)).toBe(origin);
});

test("order support opens contact and returns guests to their own tickets after sign-in", async ({
  page,
}) => {
  await mockAuth(page);
  const workspace = await workspaceFixture(page, { withActivity: true });
  try {
    await mockKnowledge(page);
    await workspace.db.exec("reset role");
    const other = "ed000000-0000-4000-8000-000000000001";
    await workspace.db.query(
      "insert into auth.users(id,email) values($1,'other@example.invalid')",
      [other],
    );
    await workspace.db.query(
      "insert into customer_tickets(user_id,topic,subject,body) values($1,'Other','Another customer ticket','This ticket must be private.')",
      [other],
    );
    await assumeCustomer(workspace.db, customerId);
    await page.goto("/resources");
    const origin = await timeOrigin(page);
    const panel = orderSupport(page);
    const contact = panel.getByRole("link", { name: "Contact support" });
    await expect(contact).toHaveAttribute("href", "/resources/support");
    await contact.click();
    await expect(page).toHaveURL(/\/resources\/support$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact Support");
    expect(await timeOrigin(page)).toBe(origin);
    await page.goBack();
    const track = panel.getByRole("link", { name: "Track existing ticket" });
    const tickets = "/account/support/tickets";
    await expect(track).toHaveAttribute("href", tickets);
    await track.click();
    await expect(page).toHaveURL(/\/login\?next=/);
    expect(new URL(page.url()).searchParams.get("next")).toBe(tickets);
    expect(await timeOrigin(page)).toBe(origin);
    const main = page.getByRole("main");
    await main.getByLabel("Email address").fill(fixtureEmail);
    await main.getByLabel("Password", { exact: true }).fill(fixturePassword);
    await main.getByRole("button", { name: "Sign In", exact: true }).click();
    await expect(page).toHaveURL(/\/account\/support\/tickets$/);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText("My support tickets");
    await expect(main.getByText("Kit assembly guide")).toBeVisible();
    await expect(main.getByText("Another customer ticket")).toHaveCount(0);
  } finally {
    await workspace.close();
  }
});

test("two characters open suggestions with arrow navigation, Escape, outside click, and URL history", async ({
  page,
}) => {
  const terms: string[] = [];
  await page.route(suggestUrl, (route) => {
    terms.push(route.request().postDataJSON().term);
    return route.fulfill({ json: [sensor, setup] });
  });
  await page.route(searchUrl, (route) => route.fulfill({ json: [sensor] }));
  await page.goto("/resources");
  const origin = await timeOrigin(page);
  const input = hubInput(page);
  await input.fill("s");
  await page.waitForTimeout(320);
  expect(terms).toEqual([]);
  await input.fill("se");
  const options = page.getByRole("listbox", { name: "Resource suggestions" }).getByRole("option");
  await expect(options).toHaveCount(2);
  expect(terms).toEqual(["se"]);
  await expect(options.first().locator("mark").first()).toHaveText(/^se$/i);
  await input.press("ArrowDown");
  await expect(options.first()).toHaveAttribute("aria-selected", "true");
  await input.press("ArrowUp");
  await expect(options.last()).toHaveAttribute("aria-selected", "true");
  await input.press("Escape");
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await expect(input).toHaveValue("se");
  await expect(input).toBeFocused();
  await input.fill("sen");
  await expect(options).toHaveCount(2);
  await page.getByRole("heading", { level: 1 }).click();
  await expect(options).toHaveCount(0);
  await input.focus();
  await expect(options).toHaveCount(2);
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(sensor.title);
  await page.goBack();
  await expect(page).toHaveURL(/\/resources\?q=sen$/);
  await expect(input).toHaveValue("sen");
  await expect(
    page
      .getByRole("region", { name: "Resource results" })
      .getByRole("link", { name: /Sensor integration/ }),
  ).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(sensor.title);
  expect(await timeOrigin(page)).toBe(origin);
});

test("rapid typing aborts the superseded request and prevents stale suggestions", async ({
  page,
}) => {
  const dispatched: string[] = [];
  const aborted: string[] = [];
  page.on("requestfailed", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/rpc/suggest_knowledge"))
      aborted.push(request.postDataJSON().term);
  });
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(suggestUrl, async (route) => {
    const term = route.request().postDataJSON().term;
    dispatched.push(term);
    if (term === "sensor") {
      await hold;
      await route.fulfill({ json: [sensor] }).catch(() => {});
    } else {
      await route.fulfill({ json: [setup] });
    }
  });
  try {
    await page.goto("/resources");
    await hubInput(page).fill("sensor");
    await expect.poll(() => dispatched).toEqual(["sensor"]);
    await hubInput(page).fill("de");
    await hubInput(page).fill("dev");
    await hubInput(page).fill("development");
    await expect(
      page.getByRole("option", { name: /Setting up the development environment/ }),
    ).toBeVisible();
    await expect.poll(() => aborted).toContain("sensor");
    release();
    expect(dispatched).toEqual(["sensor", "development"]);
    await expect(page.getByRole("option", { name: /Sensor integration/ })).toHaveCount(0);
  } finally {
    release();
  }
});

test("empty, failure and retry states work without losing the query or replacing the document", async ({
  page,
}) => {
  await page.route(suggestUrl, (route) =>
    route.request().postDataJSON().term === "service"
      ? route.fulfill({ status: 503, json: { code: "XX000", message: "Fixture internal error" } })
      : route.fulfill({ json: [] }),
  );
  let retried = false;
  await page.route(searchUrl, (route) => {
    if (route.request().postDataJSON().term !== "service" || retried)
      return route.fulfill({ json: [] });
    retried = true;
    return route.fulfill({
      status: 503,
      json: { code: "XX000", message: "Fixture internal error" },
    });
  });
  await page.goto("/resources");
  const origin = await timeOrigin(page);
  const input = hubInput(page);
  await input.fill("unmatched");
  await expect(page.getByText("No suggestions match this search.")).toBeVisible();
  await input.press("Enter");
  await expect(page).toHaveURL(/\/resources\?q=unmatched$/);
  const results = page.getByRole("region", { name: "Resource results" });
  await expect(results.getByText(/^No resources match/)).toBeVisible();
  await expect(input).toBeFocused();
  await input.fill("service");
  await expect(page.getByRole("search").filter({ has: input }).getByRole("status")).toHaveText(
    "Resources are temporarily unavailable.",
  );
  await page.getByRole("main").getByRole("button", { name: "Search", exact: true }).click();
  await expect(results.getByRole("alert")).toContainText("Resources are temporarily unavailable.");
  await expect(page.getByText("Fixture internal error")).toHaveCount(0);
  await results.getByRole("button", { name: "Try again" }).click();
  await expect(results.getByText(/^No resources match/)).toBeVisible();
  await expect(input).toHaveValue("service");
  await page.goBack();
  await expect(input).toHaveValue("unmatched");
  await page.goForward();
  await expect(input).toHaveValue("service");
  expect(await timeOrigin(page)).toBe(origin);
});

test("older schemas fall back to the published whole-term search RPC", async ({ page }) => {
  await page.route(suggestUrl, (route) =>
    route.fulfill({ status: 404, json: { code: "PGRST202" } }),
  );
  await page.route(searchUrl, (route) => route.fulfill({ json: [sensor] }));
  await page.goto("/resources");
  await hubInput(page).fill("sensor");
  await expect(
    page.getByRole("option", { name: /Sensor integration and setup guide/ }),
  ).toBeVisible();
});

test.describe("touch navigation", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 720 } });
  test("tapping the body of a discipline card opens the filtered guide library", async ({
    page,
  }) => {
    await page.route(searchUrl, (route) => route.fulfill({ json: [setup] }));
    await page.goto("/resources");
    const origin = await timeOrigin(page);
    const description = disciplineCards(page).getByText(/^Guides for software development/);
    await description.scrollIntoViewIfNeeded();
    const bounds = (await description.boundingBox())!;
    await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await expect(page).toHaveURL(/\/resources\/guides\?discipline=software$/);
    await expect(disciplineSelect(page)).toHaveValue("software");
    expect(await timeOrigin(page)).toBe(origin);
  });

  test("a popular resource opens when its metadata is tapped", async ({ page }) => {
    await page.goto("/resources");
    const origin = await timeOrigin(page);
    await popularResources(page).getByText("Orders & downloads", { exact: true }).tap();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(editorial[1].title);
    expect(await timeOrigin(page)).toBe(origin);
  });

  test("a mobile resource navigation card responds to a tap on its description", async ({
    page,
  }) => {
    await page.route(searchUrl, (route) => route.fulfill({ json: [] }));
    await page.goto("/resources");
    const origin = await timeOrigin(page);
    await navigationCards(page)
      .getByText("Find answers about orders, downloads, accounts, and projects.")
      .tap();
    await expect(page).toHaveURL(/\/resources\/help$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Help Center");
    expect(await timeOrigin(page)).toBe(origin);
  });

  test("mobile Resources closes the menu and lets a visitor tap a suggestion", async ({ page }) => {
    await page.route(suggestUrl, (route) => route.fulfill({ json: [sensor] }));
    await page.route(searchUrl, (route) => route.fulfill({ json: [] }));
    await page.goto("/about");
    const origin = await timeOrigin(page);
    await page.getByRole("button", { name: "Open menu", exact: true }).tap();
    const drawer = page.getByRole("dialog", { name: "Site navigation" });
    await expect(drawer.locator("summary").filter({ hasText: "Resources" })).toHaveCount(0);
    const link = drawer.getByRole("link", { name: "Resources", exact: true });
    await expect(link).toHaveAttribute("href", "/resources");
    await link.tap();
    await expect(drawer).toBeHidden();
    await expect(page).toHaveURL(/\/resources$/);
    await hubInput(page).fill("se");
    await page.getByRole("option", { name: /Sensor integration/ }).tap();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(sensor.title);
    expect(await timeOrigin(page)).toBe(origin);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });
});

test("ticket detail requires sign-in and preserves the return destination", async ({ page }) => {
  const path = "/account/support/tickets/22222222-2222-4222-8222-222222222222";
  await page.goto(path);
  await expect(page).toHaveURL(/\/login\?next=/);
  expect(new URL(page.url()).searchParams.get("next")).toBe(path);
});

test("Resources IA workflow navigates cleanly from hub to Project Guides topics, Documentation disciplines, and Help Center topics", async ({
  page,
}) => {
  await page.route(searchUrl, (route) => {
    const body = route.request().postDataJSON();
    return route.fulfill({
      json: starter.filter((entry) => {
        if (body.entry_kind && entry.kind !== body.entry_kind) return false;
        if (body.entry_discipline && entry.discipline !== body.entry_discipline) return false;
        if (body.entry_topic && entry.help_topic !== body.entry_topic) return false;
        if (
          body.entry_guide_topic &&
          (entry as ResourceSummary & { guide_topic?: string }).guide_topic !==
            body.entry_guide_topic
        ) {
          return false;
        }
        if (
          body.entry_doc_topic &&
          (entry as ResourceSummary & { doc_topic?: string }).doc_topic !== body.entry_doc_topic
        ) {
          return false;
        }
        return true;
      }),
    });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/resources");
  const origin = await timeOrigin(page);

  await navigationCards(page).getByRole("link", { name: "Project Guides Browse guides" }).click();
  await expect(page).toHaveURL(/\/resources\/guides$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Project Guides");

  const spotlight = page.getByRole("region", {
    name: "How to choose the right engineering project",
  });
  await expect(spotlight).toBeVisible();
  await expect(spotlight.getByRole("img", { name: /ESP32/ })).toBeVisible();

  const topicsNav = page.getByRole("navigation", { name: "Browse topics" });
  await topicsNav.getByRole("link", { name: /Buying & delivery/ }).click();
  await expect(page).toHaveURL(/\/resources\/guides\?topic=buying$/);
  await expect(
    page
      .getByRole("region", { name: "Resource results" })
      .getByRole("link", { name: /Digital files or hardware kit\?/ }),
  ).toBeVisible();

  await page.getByRole("link", { name: /Digital files or hardware kit\?/ }).click();
  await expect(page).toHaveURL(/\/resources\/guides\/digital-files-or-hardware-kit$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Digital files or hardware kit?",
  );

  // Navigate back to Hub via breadcrumb -> Documentation -> Hardware / Software / Hybrid
  await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Resources" })
    .click();
  await navigationCards(page)
    .getByRole("link", { name: /Documentation/ })
    .click();
  await expect(page).toHaveURL(/\/resources\/docs$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Documentation");

  const docEssentials = page.getByRole("region", { name: "Start with the essentials" });
  await expect(docEssentials.getByRole("link", { name: /Before you begin/ })).toBeVisible();
  await expect(
    docEssentials.getByRole("link", { name: /Understanding project files/ }),
  ).toBeVisible();

  await page
    .getByRole("navigation", { name: "Documentation disciplines" })
    .getByRole("link", { name: "Hardware", exact: true })
    .click();
  await expect(page).toHaveURL(/\/resources\/docs\?discipline=hardware$/);
  await expect(
    page
      .getByRole("region", { name: "Resource results" })
      .getByRole("link", { name: /Hardware project setup checklist/ }),
  ).toBeVisible();

  // Check Documentation topic filtering
  await page
    .getByRole("navigation", { name: "Documentation disciplines" })
    .getByRole("link", { name: "All documentation", exact: true })
    .click();
  await expect(page).toHaveURL(/\/resources\/docs$/);
  await page
    .getByRole("navigation", { name: "Documentation topics" })
    .getByRole("link", { name: /Files & formats/ })
    .click();
  await expect(page).toHaveURL(/\/resources\/docs\?topic=files-formats$/);
  await expect(
    page
      .getByRole("region", { name: "Resource results" })
      .getByRole("link", { name: /Project file structure and formats/ }),
  ).toBeVisible();

  // Check mobile reflow on Project Guides and Documentation while preserving SPA state
  expect(await timeOrigin(page)).toBe(origin);
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/resources/guides");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Project Guides");

  await page.goto("/resources/docs");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Documentation");

  await page.goto("/resources/help");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Help Center");
  await expect(page.getByRole("region", { name: "What do you need help with?" })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Need help with an order?" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Helpful resources" })).toBeVisible();

  await page.goto("/resources/support");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Contact Support");
  await expect(
    page
      .getByRole("complementary", { name: "Support options" })
      .getByRole("link", { name: "Track a ticket" }),
  ).toHaveAttribute("href", "/account/support/tickets");
  await expect(page.getByRole("region", { name: "How support works" })).toBeVisible();
});
