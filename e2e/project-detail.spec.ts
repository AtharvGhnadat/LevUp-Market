import { expect, test } from "@playwright/test";
import { mockCatalog, richDetailProjects } from "./catalog-fixture";

const RESPONSIVE_WIDTHS = [320, 375, 390, 768, 1024, 1280, 1440, 1920] as const;

test.describe("Related projects on touch screens", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 800 } });

  test("scrolls with arrows, keyboard, and touch without overflowing the page", async ({
    page,
  }) => {
    await mockCatalog(page);
    await page.goto("/projects/esp32-smart-irrigation-controller");
    const related = page.getByRole("region", { name: "Related projects" });
    const track = related.getByRole("list", { name: "Related project carousel" });
    const previous = related.getByRole("button", { name: "Previous related project" });
    const next = related.getByRole("button", { name: "Next related project" });
    await expect(previous).toBeDisabled();
    await expect(next).toBeEnabled();
    await expect(track.getByRole("link").first()).toHaveAttribute("href", /^\/projects\//);
    const firstCardBox = await track.getByRole("link").first().boundingBox();
    expect(firstCardBox).not.toBeNull();
    expect(firstCardBox!.width).toBeGreaterThanOrEqual(240);
    expect(firstCardBox!.height).toBeLessThanOrEqual(180);
    await next.tap();
    await expect(previous).toBeEnabled();
    await track.focus();
    await page.keyboard.press("End");
    await expect(next).toBeDisabled();
    await page.keyboard.press("Home");
    await expect(previous).toBeDisabled();

    await track.scrollIntoViewIfNeeded();
    const { x, y, width, height } = (await track.boundingBox())!;
    const session = await page.context().newCDPSession(page);
    const touch = async (type: "touchStart" | "touchMove" | "touchEnd", point?: number) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: point === undefined ? [] : [{ x: point, y: y + height / 2 }],
      });
    await touch("touchStart", x + width * 0.85);
    for (const fraction of [0.7, 0.55, 0.4, 0.25, 0.1]) {
      await touch("touchMove", x + width * fraction);
    }
    await touch("touchEnd");
    await expect(previous).toBeEnabled();
    await session.detach();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );

    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(previous).toBeDisabled();
    await expect(next).toBeDisabled();
  });
});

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
    const purchasePanel = page.getByTestId("purchase-panel");
    const assurance = page.getByTestId("buyer-assurance");
    await expect(price).toHaveText("₹4,499");
    await expect(
      page.getByTestId("hero-gallery-column").getByTestId("buyer-assurance"),
    ).toBeVisible();
    await expect(assurance.getByText("30-day implementation guidance")).toBeVisible();
    await expect(
      assurance.getByText(/Elite Edition includes 2 engineering revisions within a 21-day/),
    ).toBeVisible();
    await expect(assurance.getByText("Digital: Instant access")).toBeVisible();
    await expect(assurance.getByText("Hardware kit: 3–5 business days")).toBeVisible();
    await expect(purchasePanel.getByRole("button", { name: "Add to Cart" })).toBeInViewport();
    const heroBounds = await page.evaluate(() => {
      const hero = document.querySelector(
        'section[aria-label="Project media and package configuration"]',
      );
      const nav = document.querySelector('[data-testid="section-sticky-nav"]');
      const cta = document.querySelector('[data-testid="purchase-panel"] button');
      const gallery = document.querySelector('[data-testid="hero-gallery-column"]');
      const panel = document.querySelector('[data-testid="purchase-panel"]');
      if (!hero || !nav || !cta || !gallery || !panel) return null;
      return {
        heroBottom: hero.getBoundingClientRect().bottom,
        navTop: nav.getBoundingClientRect().top,
        ctaBottom: cta.getBoundingClientRect().bottom,
        galleryBottom: gallery.getBoundingClientRect().bottom,
        panelBottom: panel.getBoundingClientRect().bottom,
      };
    });
    expect(heroBounds).not.toBeNull();
    expect(heroBounds!.heroBottom).toBeLessThanOrEqual(heroBounds!.navTop + 2);
    expect(heroBounds!.ctaBottom).toBeLessThanOrEqual(600);
    expect(heroBounds!.panelBottom).toBeLessThanOrEqual(630);
    expect(Math.abs(heroBounds!.panelBottom - heroBounds!.galleryBottom)).toBeLessThanOrEqual(24);
    const assuranceAligned = await assurance.locator("li").evaluateAll((cells) => {
      if (cells.length < 3) return false;
      const tops = cells.map((cell) => cell.getBoundingClientRect().top);
      return Math.max(...tops) - Math.min(...tops) < 8;
    });
    expect(assuranceAligned).toBe(true);
    const editionSizes = await purchasePanel
      .getByRole("radio")
      .evaluateAll((radios) =>
        radios.map((radio) => [Math.round(radio.clientWidth), radio.clientHeight]),
      );
    expect(
      editionSizes.every(
        ([width, height]) =>
          Math.abs(width - editionSizes[0][0]) <= 1 && height === editionSizes[0][1],
      ),
    ).toBe(true);

    const elitePanelBox = (await purchasePanel.boundingBox())!;
    const eliteAssuranceBox = (await assurance.boundingBox())!;

    await page.getByLabel(/Delivery method/i).selectOption("hybrid");
    await expect(price).toHaveText("₹6,899");

    await page.getByRole("radio", { name: /Pro/ }).check();
    await expect(price).toHaveText("₹2,499");
    await expect(assurance.getByText("14-day implementation guidance")).toBeVisible();
    await expect(assurance.getByText(/3–5 business days/)).toHaveCount(0);
    const proPanelBox = (await purchasePanel.boundingBox())!;
    const proAssuranceBox = (await assurance.boundingBox())!;
    expect(Math.abs(proPanelBox.height - elitePanelBox.height)).toBeLessThanOrEqual(2);
    expect(Math.abs(proAssuranceBox.height - eliteAssuranceBox.height)).toBeLessThanOrEqual(2);

    await page.getByRole("radio", { name: /Ultimate/ }).check();
    await expect(price).toHaveText("₹7,999");
    const ultimatePanelBox = (await purchasePanel.boundingBox())!;
    const ultimateAssuranceBox = (await assurance.boundingBox())!;
    expect(Math.abs(ultimatePanelBox.height - elitePanelBox.height)).toBeLessThanOrEqual(2);
    expect(Math.abs(ultimateAssuranceBox.height - eliteAssuranceBox.height)).toBeLessThanOrEqual(2);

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
    const secondFaq = page.getByRole("button", {
      name: "Do I get the source code with the project?",
    });
    await secondFaq.focus();
    await page.keyboard.press("Space");
    await expect(secondFaq).toHaveAttribute("aria-expanded", "true");
    await expect(faqBtn).toHaveAttribute("aria-expanded", "false");
    const previousPanel = page.locator(`[id="${await faqBtn.getAttribute("aria-controls")}"]`);
    await expect(previousPanel).toHaveAttribute("inert", "");
    await expect.poll(() => previousPanel.evaluate((panel) => panel.clientHeight)).toBe(0);
    await page.keyboard.press("Enter");
    await expect(secondFaq).toHaveAttribute("aria-expanded", "false");
  });

  test("keeps hero left gallery sticky until package column ends, aligns two-column detail bands, and reveals sticky quick-buy on scroll", async ({
    page,
  }) => {
    await mockCatalog(page);

    const project = richDetailProjects[0];
    await page.route("**/rest/v1/projects?*", async (route) => {
      if (new URL(route.request().url()).searchParams.get("slug") !== `eq.${project.slug}`) {
        return route.fallback();
      }
      return route.fulfill({
        json: [
          {
            ...project,
            project_packages: project.project_packages.map((edition) =>
              edition.name === "Elite"
                ? {
                    ...edition,
                    deliverables: [
                      ...edition.deliverables,
                      ...Array.from({ length: 28 }, (_, index) => `Engineering file ${index + 1}`),
                    ],
                  }
                : edition,
            ),
          },
        ],
      });
    });
    // Exercise a package tall enough to scroll alongside the sticky gallery.
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/projects/esp32-smart-irrigation-controller");
    const panel = page.getByTestId("purchase-panel");
    await expect(panel).toBeVisible();
    await expect(page.getByTestId("buyer-assurance")).toBeVisible();
    await expect(page.getByTestId("sticky-quick-purchase")).toHaveCount(0);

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
      const specs = document.getElementById("specifications");
      const compare = document.getElementById("compare-editions");
      const reqs = document.getElementById("requirements");
      const faq = document.getElementById("faq");
      if (!panelEl || !galleryCol || !purchaseCol || !specs || !compare || !reqs || !faq) {
        return null;
      }
      const panelStyles = getComputedStyle(panelEl);
      const galleryStyles = getComputedStyle(galleryCol);
      return {
        panelOverflowY: panelStyles.overflowY,
        panelScrollHeight: panelEl.scrollHeight,
        panelClientHeight: panelEl.clientHeight,
        galleryPosition: galleryStyles.position,
        galleryHeight: galleryCol.getBoundingClientRect().height,
        purchaseColHeight: purchaseCol.getBoundingClientRect().height,
        specsRight: specs.getBoundingClientRect().right,
        compareLeft: compare.getBoundingClientRect().left,
        specsTop: specs.getBoundingClientRect().top,
        compareTop: compare.getBoundingClientRect().top,
        reqsRight: reqs.getBoundingClientRect().right,
        faqLeft: faq.getBoundingClientRect().left,
      };
    });
    expect(initialMetrics).not.toBeNull();
    expect(initialMetrics!.panelOverflowY).toBe("visible");
    expect(initialMetrics!.panelScrollHeight).toBeLessThanOrEqual(
      initialMetrics!.panelClientHeight + 2,
    );
    expect(initialMetrics!.galleryPosition).toBe("sticky");
    expect(initialMetrics!.purchaseColHeight).toBeGreaterThan(initialMetrics!.galleryHeight);
    expect(initialMetrics!.specsRight).toBeLessThanOrEqual(initialMetrics!.compareLeft);
    expect(Math.abs(initialMetrics!.specsTop - initialMetrics!.compareTop)).toBeLessThan(8);
    expect(initialMetrics!.reqsRight).toBeLessThanOrEqual(initialMetrics!.faqLeft);

    // Scroll gently through hero -> left gallery sticks cleanly while right package card scrolls
    await page.evaluate(() => window.scrollTo({ top: 140, behavior: "instant" }));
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

    // 2. Scroll into details (#specifications) -> sticky section nav reveals compact quick-buy action
    await page.locator("#specifications").scrollIntoViewIfNeeded();
    const quickPurchase = page.getByTestId("sticky-quick-purchase");
    await expect(quickPurchase).toBeVisible();
    await expect(quickPurchase.getByText("₹4,499")).toBeVisible();
    expect((await page.getByTestId("hero-gallery-column").boundingBox())!.y).toBeLessThan(0);

    await quickPurchase.getByRole("button", { name: "Add to Cart" }).click();
    await expect(
      page.getByRole("banner").getByRole("link", { name: "Cart, 1 item" }),
    ).toBeVisible();

    // 3. Mobile single-column hides desktop sticky quick-buy cleanly and stacks thumbnails below stage
    await page.setViewportSize({ width: 375, height: 800 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(quickPurchase).toBeHidden();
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

    // Scrolling to page footer and back up past #overview never re-triggers the hash jump
    await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
    for (let step = 0; step < 30; step++) {
      const beforeY = await page.evaluate(() => window.scrollY);
      await page.mouse.wheel(0, -140);
      await page.waitForTimeout(25);
      const afterY = await page.evaluate(() => window.scrollY);
      expect(afterY).toBeLessThanOrEqual(beforeY + 2);
      if (afterY <= 0) break;
    }
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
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
