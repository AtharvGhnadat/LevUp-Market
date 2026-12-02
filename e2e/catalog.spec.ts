import { test, expect } from "@playwright/test";
import { mockCatalog } from "./catalog-fixture";

test.describe("Storefront & Catalog Flow", () => {
  test("the catalog opening fits a complete first row on desktop and reflows at narrower sizes", async ({
    page,
  }) => {
    await mockCatalog(page);
    await page.route("https://images.unsplash.com/**", (route) => route.abort());
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/projects");
    const results = page.getByRole("region", { name: "Project catalog" });
    await expect(results.locator(".catalog-card")).toHaveCount(6);
    const sizes = [
      [320, 568],
      [375, 667],
      [390, 844],
      [768, 1024],
      [1024, 640],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
      [667, 375],
      [390, 730],
      [390, 844],
      ...[0.8, 1, 1.25, 1.5, 2].map((zoom) => [Math.round(1366 / zoom), Math.round(768 / zoom)]),
    ];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      const layout = await results.evaluate((catalog) => {
        const pane = catalog.querySelector(".catalog-results-pane")!;
        pane.scrollTop = 0;
        window.scrollTo({ top: 0, behavior: "instant" });
        const cards = Array.from(pane.querySelectorAll(".catalog-card"), (card) =>
          card.getBoundingClientRect(),
        );
        const firstRow = cards.filter((card) => Math.abs(card.top - cards[0].top) < 1);
        const heroBottom = catalog.closest(".catalog-browse")!.getBoundingClientRect().bottom;
        const nextTop = document
          .querySelector("#catalog-custom-title")!
          .closest("section")!
          .getBoundingClientRect().top;
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          firstBottom: Math.max(...firstRow.map((card) => card.bottom)),
          paneBottom: pane.getBoundingClientRect().bottom,
          headerBottom: document.querySelector(".market-header")!.getBoundingClientRect().bottom,
          introTop: document.querySelector(".catalog-intro")!.getBoundingClientRect().top,
          toolsBottom: catalog.querySelector(".catalog-controls")!.getBoundingClientRect().bottom,
          heroBottom,
          nextTop,
        };
      });
      const context = `${width}×${height} ${JSON.stringify(layout)}`;
      expect(layout.overflow, context).toBeLessThanOrEqual(1);
      expect(layout.introTop, context).toBeGreaterThanOrEqual(layout.headerBottom - 1);
      expect(layout.nextTop, context).toBeGreaterThanOrEqual(layout.heroBottom - 1);
      expect(layout.firstBottom, context).toBeLessThanOrEqual(layout.paneBottom + 1);
      if (width >= 1024 && height >= 640) {
        expect(layout.toolsBottom, context).toBeLessThanOrEqual(height);
        expect(layout.firstBottom, context).toBeLessThanOrEqual(height + 1);
      }
    }
  });

  test("homepage renders hero, navigation and sections", async ({ page }) => {
    await page.goto("/");

    // Check title
    await expect(page).toHaveTitle(/LevUp Projects/);

    // Verify main header logo exists
    const logo = page.getByRole("link", { name: /LevUp Projects/i }).first();
    await expect(logo).toBeVisible();

    const navigation = page.getByRole("navigation", { name: "Primary", exact: true });
    await expect(navigation.getByRole("link", { name: "Projects", exact: true })).toBeVisible();
    await expect(navigation.getByRole("link", { name: "Custom development" })).toHaveAttribute(
      "href",
      "/custom-project",
    );

    // Verify hero heading
    const heroTitle = page.locator("#hero-title");
    await expect(heroTitle).toBeVisible();
    await expect(heroTitle).toContainText("Ideas become projects.");
    await expect(heroTitle).toContainText("Projects become progress.");

    // Verify value/benefit assurance strip
    await expect(page.getByText("Source Code & Documentation").first()).toBeVisible();
    await expect(page.getByText("Digital & Hardware Delivery").first()).toBeVisible();

    // Verify How It Works section
    await expect(page.locator("#how-title")).toContainText("How LevUp Projects Works");
    const steps = page.getByRole("region", { name: "How LevUp Projects Works" });
    await expect(steps.getByRole("heading", { name: "Explore Projects" })).toBeVisible();
    await expect(steps.getByRole("heading", { name: "Receive Delivery" })).toBeVisible();
    await steps.getByRole("button", { name: "Custom Development" }).click();
    await expect(steps.getByRole("heading", { name: "Submit Requirements" })).toBeVisible();

    // Verify Category Grid
    await expect(page.locator("#categories-title")).toContainText("Explore Project Categories");
    await expect(page.getByRole("link", { name: /IoT Systems/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Software Projects/i })).toBeVisible();

    // Verify Featured Projects
    await expect(page.locator("#featured-title")).toContainText("Featured Projects");
    await expect(page.getByText("Autonomous Obstacle Avoidance Robot")).toBeVisible();
    await expect(page.getByText("Student Project Management System")).toBeVisible();

    // Verify Custom Project banner
    await expect(page.locator("#custom-title")).toContainText("Custom Project");
    await expect(page.getByRole("link", { name: "Request Custom Project" }).first()).toBeVisible();
  });

  test("published catalog aligns cards across breakpoints and supports browsing", async ({
    page,
  }) => {
    test.slow();
    await mockCatalog(page);
    await page.route("https://images.unsplash.com/**", (route) => route.abort());
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/projects");
    const catalog = page.getByRole("region", { name: "Project catalog" });
    const cards = catalog.locator("article");
    await expect(catalog.getByRole("status")).toHaveText("9 projects");
    await expect(cards).toHaveCount(6);
    await expect(catalog.getByText("No project image")).toHaveCount(6);
    await expect(catalog.getByText("Price unavailable")).toHaveCount(1);
    await expect(
      page.getByRole("main").getByRole("link", { name: "Request a Custom Project" }),
    ).toHaveCount(1);

    for (const width of [320, 375, 768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const measure = await cards.evaluateAll((items) => {
        const firstRow = items.filter(
          (item) =>
            Math.abs(item.getBoundingClientRect().top - items[0].getBoundingClientRect().top) < 1,
        );
        const spread = (selector: string) => {
          const tops = firstRow.map((item) => {
            const element = item.querySelector(selector);
            return element!.getBoundingClientRect().top - item.getBoundingClientRect().top;
          });
          return Math.max(...tops) - Math.min(...tops);
        };
        const widths = firstRow.map((item) => item.getBoundingClientRect().width);
        const heights = firstRow.map((item) => item.getBoundingClientRect().height);
        const cover = items[0].querySelector("figure")!.getBoundingClientRect();
        return {
          columns: firstRow.length,
          widths: Math.max(...widths) - Math.min(...widths),
          heights: Math.max(...heights) - Math.min(...heights),
          ratio: cover.width / cover.height,
          overflow: document.documentElement.scrollWidth - innerWidth,
          alignment: Math.max(
            ...["category", "title", "summary", "technologies", "price", "action"].map((area) =>
              spread(`.catalog-card__${area}`),
            ),
          ),
        };
      });
      expect(measure.columns, `${width}px columns`).toBe(width >= 1024 ? 3 : width >= 640 ? 2 : 1);
      expect(measure.widths, `${width}px widths`).toBeLessThan(1);
      expect(measure.heights, `${width}px heights`).toBeLessThan(1);
      expect(measure.ratio, `${width}px image ratio`).toBeCloseTo(4 / 3, 2);
      expect(measure.overflow, `${width}px page overflow`).toBe(0);
      expect(measure.alignment, `${width}px card alignment`).toBeLessThan(1);
    }

    await catalog.getByRole("button", { name: "Next page" }).click();
    await expect(cards).toHaveCount(3);
    await expect(page).toHaveURL(/page=2/);
    await page.reload();
    await expect(cards).toHaveCount(3);
    await catalog.getByRole("combobox", { name: "Sort projects" }).selectOption("price-asc");
    await expect(cards.first()).toContainText("ESP32 sensor");
    await catalog.getByRole("button", { name: "List view" }).click();
    await expect(cards.first()).toHaveCSS("display", "grid");
    await catalog.getByRole("button", { name: "Grid view" }).click();

    await page.setViewportSize({ width: 320, height: 640 });
    const filters = catalog.getByRole("button", { name: "Filters", exact: true });
    await filters.click();
    const drawer = page.getByRole("dialog", { name: "Catalog filters" });
    await expect(drawer).toBeVisible();
    await drawer.getByRole("checkbox", { name: "IoT Systems" }).check();
    await drawer.getByRole("button", { name: "Show 4 projects" }).click();
    await expect(drawer).toBeHidden();
    await expect(filters).toBeFocused();
    await expect(cards).toHaveCount(4);
    await filters.click();
    await page.keyboard.press("Escape");
    await expect(filters).toBeFocused();
    await catalog.getByRole("button", { name: "Remove IoT Systems filter" }).click();
    const search = catalog.getByRole("searchbox", { name: "Search the project catalog" });
    await search.fill("does not exist");
    await expect(
      catalog.getByRole("heading", { name: "No projects match your search" }),
    ).toBeVisible();
    await search.fill("ESP32 sensor");
    await expect(cards).toHaveCount(1);
    await cards.getByRole("link", { name: "View packages for ESP32 sensor" }).click();
    await expect(page.getByRole("heading", { name: "ESP32 sensor" })).toBeVisible();
    await expect(page.getByText("₹123.45")).toBeVisible();
    const assurances = page.getByRole("region", { name: "Build and delivery assurances" });
    await expect(assurances.getByText("14-day implementation guidance")).toBeVisible();
    await expect(
      assurances.getByText(
        "Pro Edition includes 1 engineering revision within a 7-day setup window.",
      ),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Add to Cart" })).toBeVisible();
  });

  test("desktop results scroll independently while mobile uses the document", async ({ page }) => {
    await mockCatalog(page);
    await page.route("https://images.unsplash.com/**", (route) => route.abort());
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/projects");

    const catalog = page.getByRole("region", { name: "Project catalog" });
    const results = catalog.getByRole("group", { name: "Catalog results" });
    const rail = catalog.getByRole("complementary", { name: "Catalog filters" });
    const pager = catalog.getByRole("navigation", { name: "Catalog pagination" });
    await expect(catalog.getByRole("status")).toHaveText("9 projects");
    await expect(rail.getByRole("checkbox", { name: "IoT Systems" })).toHaveAttribute(
      "aria-description",
      "4 matching projects",
    );
    await expect(rail.getByText("Price range", { exact: true })).toBeInViewport();
    await expect(results).toHaveCSS("overflow-y", "auto");
    await expect(pager).toBeInViewport();
    const railTop = (await rail.boundingBox())?.y;
    const pageTop = await page.evaluate(() => scrollY);

    await results.hover();
    await page.mouse.wheel(0, 1600);
    await expect.poll(() => results.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => scrollY)).toBe(pageTop);
    expect((await rail.boundingBox())?.y).toBe(railTop);
    await expect(pager).toBeInViewport();
    await pager.getByRole("button", { name: "Next page" }).click();
    await expect(results).toBeFocused();
    await expect.poll(() => results.evaluate((element) => element.scrollTop)).toBe(0);
    await expect(pager).toContainText("7–9 of 9 projects");
    const filterScroll = rail.locator(".catalog-filter-scroll");
    await rail.getByText("Delivery", { exact: true }).click();
    await rail.getByText("Technology", { exact: true }).click();
    await filterScroll.hover();
    await page.mouse.wheel(0, 1100);
    await expect
      .poll(() => filterScroll.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);
    expect(await results.evaluate((element) => element.scrollTop)).toBe(0);
    expect(await page.evaluate(() => scrollY)).toBe(pageTop);

    await page.setViewportSize({ width: 375, height: 700 });
    await expect(rail).toBeHidden();
    await expect(results).toHaveCSS("overflow-y", "visible");
    await catalog.getByRole("button", { name: "Filters" }).click();
    const drawer = page.getByRole("dialog", { name: "Catalog filters" });
    await expect(drawer).toBeVisible();
    await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
    await drawer.getByRole("button", { name: "Close filters" }).click();
    await expect(drawer).toBeHidden();
  });

  test("project details return shoppers to the same filtered list and scroll position", async ({
    page,
  }) => {
    await mockCatalog(page);
    await page.route("https://images.unsplash.com/**", (route) => route.abort());
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/projects?q=project&delivery=digital&sort=name&view=list");
    const catalog = page.getByRole("region", { name: "Project catalog" });
    const results = catalog.getByRole("group", { name: "Catalog results" });
    await expect(catalog.getByRole("status")).toHaveText("4 projects");
    const title = results.getByRole("link", { name: "ESP32 sensor", exact: true });
    await title.scrollIntoViewIfNeeded();
    const previousScroll = await results.evaluate((element) => element.scrollTop);
    expect(previousScroll).toBeGreaterThan(0);
    const previousUrl = page.url();

    await title.click();
    await expect(page.getByRole("heading", { name: "ESP32 sensor", exact: true })).toBeVisible();
    await page.goBack();
    await expect(catalog.getByRole("status")).toHaveText("4 projects");
    await expect.poll(() => results.evaluate((element) => element.scrollTop)).toBe(previousScroll);
    await expect(page).toHaveURL(previousUrl);

    await title.click();
    await page.getByRole("link", { name: "Back to results" }).click();
    await expect(catalog.getByRole("status")).toHaveText("4 projects");
    await expect.poll(() => results.evaluate((element) => element.scrollTop)).toBe(previousScroll);
    await expect(page).toHaveURL(previousUrl);
    await expect(title).toBeFocused();
    await catalog.getByRole("button", { name: "Clear all filters" }).click();
    await expect(catalog.getByRole("status")).toHaveText("9 projects");
    await expect(catalog.getByRole("searchbox")).toHaveValue("project");
  });

  test("mobile filters stay within reach and custom projects link to a prefilled quote", async ({
    page,
  }) => {
    await mockCatalog(page);
    await page.setViewportSize({ width: 375, height: 700 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/projects?page=2");
    const catalog = page.getByRole("region", { name: "Project catalog" });
    await expect(catalog.getByRole("status")).toHaveText("9 projects");
    await page.evaluate(() => window.scrollTo({ top: 650, behavior: "instant" }));
    await expect(catalog.getByRole("button", { name: "Filters", exact: true })).toBeInViewport();
    await expect(catalog.getByRole("combobox", { name: "Sort projects" })).toBeInViewport();
    await catalog.getByRole("link", { name: "Request a quote for Controller 9" }).click();
    await expect(page.getByRole("textbox", { name: "Project title", exact: true })).toHaveValue(
      "Custom build: Controller 9",
    );
  });

  test("catalog motion and site scrolling follow the reduced-motion preference", async ({
    page,
  }) => {
    await mockCatalog(page);
    await page.route("https://images.unsplash.com/**", (route) => route.abort());
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/projects");

    const catalog = page.getByRole("region", { name: "Project catalog" });
    const firstResult = catalog
      .getByRole("list", { name: "Projects", exact: true })
      .locator(":scope > li")
      .first();
    const card = firstResult.locator("article");
    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "smooth");
    await expect(firstResult).toHaveCSS("animation-name", "catalog-appear");
    await card.hover();
    await expect(card).toHaveCSS("translate", "0px -3px");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
    await expect(firstResult).toHaveCSS("animation-name", "none");
    await expect(card).toHaveCSS("translate", "none");
  });

  test("empty and failed catalog responses have distinct recovery states", async ({ page }) => {
    await page.route("**/rest/v1/projects?*", (route) =>
      route.fulfill({ status: 403, json: { message: "Test unavailable" } }),
    );
    await page.goto("/projects");
    await expect(page.getByRole("alert")).toContainText("The catalog couldn’t load");
    await mockCatalog(page, []);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(
      page.getByRole("heading", { name: "No projects are currently listed" }),
    ).toBeVisible();
  });
});
