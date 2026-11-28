import { expect, test } from "@playwright/test";
import { mockCatalog } from "./catalog-fixture";

const RESPONSIVE_WIDTHS = [320, 375, 390, 768, 1024, 1280, 1440, 1920] as const;

test.describe("Product Details Page", () => {
  test("renders desktop vertical gallery rail, hover/arrow/zoom gallery, progressive specs, and DB-backed package pricing", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockCatalog(page);
    await page.goto("/projects/esp32-smart-irrigation-controller");

    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "ESP32 Smart Irrigation Controller" }),
    ).toBeVisible();

    // Streamlined layout: generic quick-spec & confidence strips removed
    await expect(page.getByTestId("project-quick-spec")).toHaveCount(0);
    await expect(page.getByText("Bench-tested prototype")).toHaveCount(0);

    // Gallery: desktop vertical left rail + object-contain + hover preview + arrows + zoom
    const thumbGroup = page.getByRole("group", { name: "Project gallery thumbnails" });
    const thumbs = thumbGroup.locator("button");
    await expect(thumbs).toHaveCount(4);

    const galleryLayout = await page.evaluate(() => {
      const thumbsEl = document.querySelector('[aria-label="Project gallery thumbnails"]');
      const stageEl = document.querySelector('[data-testid="gallery-main-stage"]');
      const stageImg = stageEl?.querySelector("img");
      if (!thumbsEl || !stageEl || !stageImg) return null;
      const tb = thumbsEl.getBoundingClientRect();
      const sb = stageEl.getBoundingClientRect();
      return {
        thumbRight: tb.right,
        stageLeft: sb.left,
        thumbTop: tb.top,
        stageTop: sb.top,
        objectFit: getComputedStyle(stageImg).objectFit,
        stageBottom: sb.bottom,
      };
    });
    expect(galleryLayout).not.toBeNull();
    expect(galleryLayout!.thumbRight).toBeLessThanOrEqual(galleryLayout!.stageLeft + 4);
    expect(Math.abs(galleryLayout!.thumbTop - galleryLayout!.stageTop)).toBeLessThan(24);
    expect(galleryLayout!.objectFit).toBe("contain");

    await expect(page.getByText("1 / 4")).toBeVisible();
    // Desktop hover-to-preview updates active photo without clicking or scrolling
    await thumbs.nth(1).hover();
    await expect(page.getByText("2 / 4")).toBeVisible();
    await page.getByRole("button", { name: "Next project image" }).click();
    await expect(page.getByText("3 / 4")).toBeVisible();

    // Keyboard arrow switching on main gallery stage
    const mainStage = page.getByTestId("gallery-main-stage");
    await mainStage.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByText("4 / 4")).toBeVisible();

    // Edition selection + separate Delivery method + live price
    const price = page.getByTestId("selected-package-price");
    await expect(price).toHaveText("₹4,499");

    await page.getByLabel(/Delivery method/i).selectOption("hybrid");
    await expect(price).toHaveText("₹6,899");

    await page.getByRole("radio", { name: /Pro/ }).check();
    await expect(price).toHaveText("₹2,499");

    await page.getByRole("radio", { name: /Ultimate/ }).check();
    await expect(price).toHaveText("₹7,999");

    // Inspecting fullscreen zoom keeps selected package edition & price intact
    await page.getByRole("button", { name: /Inspect .* fullscreen/i }).click();
    const dialog = page.getByRole("dialog", { name: /Fullscreen gallery/i });
    await expect(dialog).toBeVisible();
    const zoomBtn = dialog.getByRole("button", { name: /Zoom in on project image/i });
    await zoomBtn.click();
    await expect(dialog.getByRole("button", { name: /Reset image zoom/i })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("radio", { name: /Ultimate/ })).toBeChecked();
    await expect(price).toHaveText("₹7,999");

    // Progressive disclosure for technical specifications when > 5 rows
    await expect(page.getByRole("cell", { name: /Arduino IDE/ })).toBeVisible();
    const expandSpecsBtn = page.getByRole("button", { name: "Show all 6 specifications" });
    await expect(expandSpecsBtn).toBeVisible();
    await expandSpecsBtn.click();
    await expect(page.getByRole("button", { name: "Show fewer specifications" })).toBeVisible();
    await expect(page.getByRole("cell", { name: /breadboard\/relay wiring/i })).toBeVisible();

    // Add to Cart + View cart + Request customization link
    const purchasePanel = page.getByTestId("purchase-panel");
    await purchasePanel.getByRole("button", { name: "Add to Cart" }).click();
    await expect(
      page.getByRole("banner").getByRole("link", { name: "Cart, 1 item" }),
    ).toBeVisible();
    await expect(purchasePanel.getByRole("link", { name: "View cart" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Request customization" }).first()).toHaveAttribute(
      "href",
      /\/custom-project\?project=esp32-smart-irrigation-controller/,
    );

    // Consolidated deliverables & requirements section hides protected downloads from guests
    await expect(
      page.getByRole("heading", { level: 2, name: "Deliverables & requirements" }),
    ).toBeVisible();
    await expect(
      page.getByText(
        "Detailed source code and build files available only with an eligible purchase.",
      ),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^Download$/ })).toHaveCount(0);

    // Keyboard FAQ accordion toggle
    const faqBtn = page.getByRole("button", {
      name: /What is the difference between Pro, Elite and Ultimate editions\?/i,
    });
    await faqBtn.focus();
    await page.keyboard.press("Enter");
    await expect(faqBtn).toHaveAttribute("aria-expanded", "true");
  });

  test("keeps hero left gallery sticky until package column ends, then transitions purchase dock onto the left rail while scrolling details", async ({
    page,
  }) => {
    await mockCatalog(page);

    // 1. Hero sticky gallery alongside taller Right package + assurance column
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/projects/esp32-smart-irrigation-controller");
    const panel = page.getByTestId("purchase-panel");
    const dock = page.getByTestId("details-sticky-rail");
    await expect(panel).toBeVisible();
    await expect(page.getByTestId("buyer-assurance")).toBeVisible();
    await expect(dock).toHaveAttribute("data-dock-mode", "summary");

    const initialMetrics = await page.evaluate(() => {
      const panelEl = document.querySelector(
        '[data-testid="purchase-panel"]',
      ) as HTMLElement | null;
      const galleryCol = document.querySelector(
        '[data-testid="hero-gallery-column"]',
      ) as HTMLElement | null;
      const purchaseCol = document.querySelector(
        '[data-testid="hero-purchase-column"]',
      ) as HTMLElement | null;
      if (!panelEl || !galleryCol || !purchaseCol) return null;
      const panelStyles = getComputedStyle(panelEl);
      const galleryStyles = getComputedStyle(galleryCol);
      return {
        panelOverflowY: panelStyles.overflowY,
        panelScrollHeight: panelEl.scrollHeight,
        panelClientHeight: panelEl.clientHeight,
        galleryPosition: galleryStyles.position,
        galleryHeight: galleryCol.getBoundingClientRect().height,
        purchaseColHeight: purchaseCol.getBoundingClientRect().height,
      };
    });
    expect(initialMetrics).not.toBeNull();
    expect(initialMetrics!.panelOverflowY).toBe("visible");
    expect(initialMetrics!.panelScrollHeight).toBeLessThanOrEqual(
      initialMetrics!.panelClientHeight + 2,
    );
    expect(initialMetrics!.galleryPosition).toBe("sticky");
    expect(initialMetrics!.purchaseColHeight).toBeGreaterThan(initialMetrics!.galleryHeight);

    // Scroll gently through hero -> left gallery sticks cleanly while right package card scrolls
    await page.evaluate(() => window.scrollTo(0, 140));
    const midHero = await page.evaluate(() => {
      const header = document.querySelector(".market-header");
      const galleryCol = document.querySelector('[data-testid="hero-gallery-column"]');
      if (!header || !galleryCol) return null;
      return {
        headerBottom: header.getBoundingClientRect().bottom,
        galleryTop: galleryCol.getBoundingClientRect().top,
      };
    });
    expect(midHero).not.toBeNull();
    expect(midHero!.galleryTop).toBeGreaterThanOrEqual(midHero!.headerBottom - 2);

    // 2. Scroll into details (#specifications) -> left rail transitions into interactive purchase dock
    await page.locator("#specifications").scrollIntoViewIfNeeded();
    await expect(dock).toHaveAttribute("data-dock-mode", "purchase");

    const dockMetrics = await page.evaluate(() => {
      const dockEl = document.querySelector('[data-testid="details-sticky-rail"]');
      const specsEl = document.getElementById("specifications");
      const navEl = document.querySelector('[data-testid="section-sticky-nav"]');
      if (!dockEl || !specsEl || !navEl) return null;
      const db = dockEl.getBoundingClientRect();
      const sb = specsEl.getBoundingClientRect();
      const nb = navEl.getBoundingClientRect();
      return {
        dockPosition: getComputedStyle(dockEl).position,
        dockLeft: db.left,
        dockRight: db.right,
        dockTop: db.top,
        dockBottom: db.bottom,
        specsLeft: sb.left,
        navBottom: nb.bottom,
        viewportHeight: window.innerHeight,
      };
    });
    expect(dockMetrics).not.toBeNull();
    expect(dockMetrics!.dockPosition).toBe("sticky");
    expect(dockMetrics!.dockRight).toBeLessThanOrEqual(dockMetrics!.specsLeft);
    expect(dockMetrics!.dockTop).toBeGreaterThanOrEqual(dockMetrics!.navBottom - 2);
    expect(dockMetrics!.dockBottom).toBeLessThanOrEqual(dockMetrics!.viewportHeight + 12);

    // Selecting Ultimate from left details sticky dock stays synced with compare table & hero card
    await dock.getByRole("button", { name: "Ultimate" }).click();
    await expect(dock.getByRole("button", { name: "Ultimate" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("radio", { name: /Ultimate/ })).toBeChecked();

    // 3. Mobile single-column hides desktop sticky rail cleanly and stacks thumbnails below stage
    await page.setViewportSize({ width: 375, height: 800 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(dock).toBeHidden();
    const mobileMetrics = await page.evaluate(() => {
      const thumbs = document.querySelector('[aria-label="Project gallery thumbnails"]')!;
      const stage = document.querySelector('[data-testid="gallery-main-stage"]')!;
      const panelEl = document.querySelector('[data-testid="purchase-panel"]')!;
      const ps = getComputedStyle(panelEl);
      return {
        thumbTop: thumbs.getBoundingClientRect().top,
        stageBottom: stage.getBoundingClientRect().bottom,
        panelOverflowY: ps.overflowY,
      };
    });
    expect(mobileMetrics.thumbTop).toBeGreaterThanOrEqual(mobileMetrics.stageBottom - 4);
    expect(mobileMetrics.panelOverflowY).toBe("visible");
  });

  test("sticky section navigation supports click scrolling, keyboard arrows, deep links, and browser history", async ({
    page,
  }) => {
    await mockCatalog(page);

    // Direct deep link load clears sticky navbar + sticky sub-nav without obscuring heading
    await page.goto("/projects/esp32-smart-irrigation-controller#specifications");
    const stickyNav = page.getByTestId("section-sticky-nav");
    await expect(stickyNav).toBeVisible();

    const specLink = stickyNav.getByRole("link", { name: "Specifications" });
    await expect(specLink).toHaveAttribute("aria-current", "location");

    const clearance = await page.evaluate(() => {
      const heading = document.getElementById("specs-heading");
      const nav = document.querySelector('[data-testid="section-sticky-nav"]');
      if (!heading || !nav) return null;
      return {
        headingTop: heading.getBoundingClientRect().top,
        stickyBottom: nav.getBoundingClientRect().bottom,
      };
    });
    expect(clearance).not.toBeNull();
    expect(clearance!.headingTop).toBeGreaterThanOrEqual(clearance!.stickyBottom - 4);

    // Keyboard ArrowRight advances focus cleanly across tabs
    await specLink.focus();
    await page.keyboard.press("ArrowRight");
    await expect(stickyNav.getByRole("link", { name: "Compare editions" })).toBeFocused();

    // Clicking FAQ pushes hash history and moves active underline indicator cleanly
    const faqTab = stickyNav.getByRole("link", { name: "FAQ" });
    await faqTab.click();
    await expect(page).toHaveURL(/#faq$/);
    await expect(faqTab).toHaveAttribute("aria-current", "location");

    // Browser Back returns to #specifications and syncs active tab without full page reload
    await page.goBack();
    await expect(page).toHaveURL(/#specifications$/);
    await expect(specLink).toHaveAttribute("aria-current", "location");
  });

  test("adapts intelligently for single-image projects, partial packages, unavailable packages, and invalid slugs", async ({
    page,
  }) => {
    await mockCatalog(page);

    // Single-image + partial editions (Pro & Elite only, zero fake thumbnails or prev/next arrows)
    await page.goto("/projects/smart-greenhouse-monitoring-system");
    await expect(
      page.getByRole("heading", { name: "Smart Greenhouse Monitoring System" }),
    ).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(2);
    await expect(page.getByRole("group", { name: "Project gallery thumbnails" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Next project image" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Previous project image" })).toHaveCount(0);
    await expect(page.getByTestId("project-quick-spec")).toHaveCount(0);

    // Unavailable out-of-stock package disabled cleanly
    await page.goto("/projects/iot-water-level-monitoring-system");
    await expect(
      page.getByRole("heading", { name: "IoT Water Level Monitoring System" }),
    ).toBeVisible();
    await expect(page.getByRole("radio", { name: /Elite/ })).toBeDisabled();

    // Missing / invalid product ID
    await page.goto("/projects/unknown-slug-404");
    await expect(page.getByRole("heading", { name: "Project unavailable" })).toBeVisible();
  });

  test("handles missing/broken images cleanly and satisfies reduced-motion", async ({ page }) => {
    await mockCatalog(page);
    await page.route("**/projects/embedded-weather-station.jpg", (route) => route.abort());
    await page.emulateMedia({ reducedMotion: "reduce" });

    await page.goto("/projects/esp32-smart-irrigation-controller");
    await expect(page.getByTestId("gallery-fallback")).toBeVisible();

    const faqBtn = page.getByRole("button", {
      name: /What is the difference between Pro, Elite and Ultimate editions\?/i,
    });
    const transitionDuration = await faqBtn
      .locator("svg")
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).transitionDuration));
    expect(transitionDuration).toBeLessThan(0.001);
  });

  test("responsive layout has zero horizontal overflow, clean sticky layering, and non-obscured footer across 320-1920px and zoom", async ({
    page,
  }) => {
    await mockCatalog(page);
    await page.goto("/projects/esp32-smart-irrigation-controller");
    await expect(
      page.getByRole("heading", { level: 1, name: "ESP32 Smart Irrigation Controller" }),
    ).toBeVisible();

    for (const width of RESPONSIVE_WIDTHS) {
      await test.step(`viewport ${width}px`, async () => {
        await page.setViewportSize({ width, height: 800 });
        await page.evaluate(() => window.scrollTo(0, 0));

        const overflowTop = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflowTop).toBeLessThanOrEqual(0);
        await expect(page.getByTestId("mobile-purchase-bar")).toHaveCount(0);

        // Scroll past hero to specs -> verify sticky section nav does not overlap site header
        await page.locator("#specifications").scrollIntoViewIfNeeded();
        const stickyCheck = await page.evaluate(() => {
          const header = document.querySelector(".market-header");
          const nav = document.querySelector('[data-testid="section-sticky-nav"]');
          if (!header || !nav) return null;
          return {
            headerBottom: header.getBoundingClientRect().bottom,
            navTop: nav.getBoundingClientRect().top,
          };
        });
        expect(stickyCheck).not.toBeNull();
        expect(stickyCheck!.navTop).toBeGreaterThanOrEqual(stickyCheck!.headerBottom - 2);

        if (width < 1024) {
          await expect(page.getByTestId("mobile-purchase-bar")).toBeVisible();
        } else {
          await expect(page.getByTestId("mobile-purchase-bar")).toBeHidden();
        }

        // Scroll to footer -> sticky bar hides cleanly so footer is never obscured
        const footer = page.getByRole("contentinfo");
        await footer.scrollIntoViewIfNeeded();
        await expect(page.getByTestId("mobile-purchase-bar")).toHaveCount(0);

        const overflowBottom = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflowBottom).toBeLessThanOrEqual(0);
      });
    }

    // Check browser zoom reflow equivalencies (150% and 200% at desktop screens)
    for (const zoomWidth of [853, 720, 640]) {
      await page.setViewportSize({ width: zoomWidth, height: 800 });
      await page.evaluate(() => window.scrollTo(0, 0));
      const zoomOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(zoomOverflow).toBeLessThanOrEqual(0);
    }
  });
});
