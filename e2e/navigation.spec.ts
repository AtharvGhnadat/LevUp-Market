import { expect, test, type Page } from "@playwright/test";
import { mockCatalog } from "./catalog-fixture";

test.beforeEach(async ({ page }) => {
  await page.route("https://images.unsplash.com/**", (route) => route.abort());
});

function header(page: Page) {
  return page.getByRole("banner");
}

test("the homepage reserves artwork space while keeping the hero actions available", async ({
  page,
}) => {
  const artwork = "**/workbench/monochrome-electronics-kit-and-robot.webp";
  const { promise, resolve } = Promise.withResolvers<void>();
  await page.setViewportSize({ width: 390, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route(artwork, async (route) => {
    await promise;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const hero = page.getByRole("region", { name: /Ideas become projects/ });
  const image = hero.getByRole("img", { name: /electronics kit/ });
  const skeleton = hero.locator(".loading-placeholder");
  let initialHeight: number;
  try {
    await expect(skeleton).toBeVisible();
    await expect(skeleton).toHaveCSS("animation-name", "none");
    await expect(hero.getByRole("link", { name: "Explore Projects" })).toBeVisible();
    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
    initialHeight = (await image.boundingBox())!.height;
    expect(initialHeight).toBeGreaterThan(0);
  } finally {
    resolve();
  }
  await expect(skeleton).toHaveCount(0);
  const finalHeight = (await image.boundingBox())!.height;
  expect(finalHeight).toBeCloseTo(initialHeight, 0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "smooth");
});

test("About renders interactive blueprint, live workflow steps, disciplines, and fits narrow screens", async ({
  page,
}) => {
  await page.goto("/about");
  const about = page.getByRole("main").getByRole("article");
  await expect(about.getByRole("heading", { level: 1 })).toHaveText(
    "Engineering projects, made ready for the real world.",
  );
  await expect(about.getByRole("link", { name: "Explore projects", exact: true })).toHaveAttribute(
    "href",
    "/projects",
  );
  await expect(
    about.getByRole("link", { name: "Request a custom build", exact: true }),
  ).toHaveAttribute("href", "/custom-project");
  await expect(about.getByRole("heading", { name: /What LevUp.*actually provides/ })).toBeVisible();
  await expect(about.getByRole("heading", { name: "What you can expect" })).toBeVisible();
  await expect(page.locator("#custom-title")).toHaveCount(1);

  // Hovering the interactive buyer kit region unpacks all four component notations
  const kitRegion = about.getByRole("region", { name: "Inside every project kit" });
  await expect(kitRegion).toBeVisible();
  await kitRegion.hover();
  await expect(about.getByRole("button", { name: /Inspect PCB \/ Controller/ })).toBeVisible();
  await expect(about.getByRole("button", { name: /Inspect Sensors \/ I\/O/ })).toBeVisible();
  await expect(
    about.getByRole("button", { name: /Inspect Source Code \(Documented\)/ }),
  ).toBeVisible();
  await expect(about.getByRole("button", { name: /Inspect Circuit & Setup Guides/ })).toBeVisible();

  // Interactive processing step switch updates active stage cleanly
  await about.getByRole("button", { name: /03.*Delivery & documentation/ }).click();
  await expect(about.getByText("Stage 03 / 04 · Deliver")).toBeVisible();

  for (const width of [320, 375, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await page.setViewportSize({ width: 375, height: 700 });
  await about.getByRole("link", { name: "Explore projects", exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await page.goBack();
  await about.getByRole("link", { name: "Discuss your project", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Plan your custom build." })).toBeVisible();
});

test("the pointer-opened Account disclosure closes on Escape and keeps focus", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login");
  const trigger = header(page).getByRole("button", { name: "Account", exact: true });
  await expect(trigger).toHaveAttribute("aria-disabled", "false");
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});

test("desktop Projects is a direct keyboard-accessible catalog link", async ({ page }) => {
  await mockCatalog(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const banner = header(page);
  const nav = banner.getByRole("navigation", { name: "Primary" });
  const projects = nav.getByRole("link", { name: "Projects", exact: true });
  await expect(projects).toBeVisible();
  await expect(projects).toHaveAttribute("href", "/projects");
  await expect(projects).not.toHaveAttribute("aria-expanded");
  await expect(projects.locator("svg")).toHaveCount(0);

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(banner.getByRole("link", { name: "LevUp Projects home" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(projects).toBeFocused();
  await expect(projects).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/projects$/);
  await expect(projects).toHaveAttribute("aria-current", "page");

  await page.goto("/projects/esp32-smart-irrigation-controller");
  await expect(projects).toHaveAttribute("aria-current", "location");
  await projects.click();
  await expect(page).toHaveURL(/\/projects$/);
});

test("public header links to working destinations, including Sign In and Create Account", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/projects");
  const banner = header(page);
  const account = banner.getByRole("button", { name: "Account", exact: true });
  await expect(account).toHaveAttribute("aria-disabled", "false");
  await account.click();
  const nav = banner.getByRole("navigation", { name: "Primary" });
  await expect(banner.getByRole("link", { name: "Sign in", exact: true })).toHaveAttribute(
    "href",
    "/login",
  );
  await expect(banner.getByRole("link", { name: "Create account", exact: true })).toHaveAttribute(
    "href",
    "/signup",
  );
  await page.keyboard.press("Escape");
  await expect(account).toBeFocused();
  await nav.getByRole("link", { name: "Custom development" }).click();
  await expect(page.getByRole("heading", { name: "Plan your custom build." })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Custom development" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await nav.getByRole("link", { name: "How it works" }).click();
  await expect(page).toHaveURL(/\/#how-it-works$/);
  await expect(page.getByRole("heading", { name: "How LevUp Projects Works" })).toBeInViewport();
  await expect(nav.getByRole("link", { name: "How it works" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("legacy How it works URL opens and focuses the homepage section", async ({ page }) => {
  await page.goto("/how-it-works");
  await expect(page).toHaveURL(/\/#how-it-works$/);
  const section = page.getByRole("region", { name: "How LevUp Projects Works" });
  await expect(section).toBeFocused();
  await expect(section.getByRole("heading", { level: 2 })).toBeInViewport();
});

for (const width of [390, 1440]) {
  test(`site search opens, clears, dismisses, and submits at ${width}px`, async ({ page }) => {
    await mockCatalog(page);
    await page.setViewportSize({ width, height: 820 });
    await page.goto("/");
    const banner = header(page);
    const trigger = banner.getByRole("button", { name: "Search projects" });
    const search = page.getByRole("dialog", { name: "Search projects" });
    const input = search.getByRole("searchbox");

    await expect(trigger).toBeVisible();
    await page.keyboard.press("Control+k");
    await expect(input).toBeFocused();
    await input.fill("ESP32");
    await expect(search.getByRole("link", { name: /ESP32 sensor/ })).toHaveAttribute(
      "href",
      "/projects/test-project-1?catalog=published",
    );
    await input.press("Escape");
    await expect(search).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await input.fill("no-match-in-the-catalog");
    await expect(search.getByText(/No listings match/)).toBeVisible();
    await search.getByRole("button", { name: "Clear search" }).click();
    await expect(input).toHaveValue("");
    await expect(input).toBeFocused();
    await expect(search.getByRole("link", { name: "IoT & Electronics" })).toHaveAttribute(
      "href",
      "/projects?category=iot-electronics",
    );
    await search.getByRole("button", { name: "Close search" }).click();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await input.fill("ESP32");
    await input.press("Enter");
    await expect(page).toHaveURL(/\/projects\?q=ESP32$/);
    await expect(page.getByRole("main").locator("article").first()).toBeVisible();
  });
}

test("compact drawer manages focus, section links and the switch to desktop", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 600 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const banner = header(page);
  const menu = banner.getByRole("button", { name: "Open menu" });
  const drawer = page.getByRole("dialog", { name: "Site navigation" });
  const close = drawer.getByRole("button", { name: "Close menu" });
  const cart = banner.getByRole("link", { name: "Cart, 0 items" });

  await menu.focus();
  await page.keyboard.press("Enter");
  await expect(close).toBeFocused();
  expect(
    await drawer.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).transitionDuration),
    ),
  ).toBeLessThan(0.001);
  await expect(drawer.getByRole("link", { name: "About", exact: true })).toBeVisible();
  await expect(page.locator("#mobile-menu:modal")).toHaveCount(1);
  const projects = drawer.getByRole("link", { name: "Projects", exact: true });
  await expect(projects).toHaveAttribute("href", "/projects");
  await expect(drawer.locator("summary")).toHaveCount(0);
  await projects.focus();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");

  await menu.click();
  await projects.click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(drawer).toBeHidden();

  await menu.click();
  await expect(projects).toHaveAttribute("aria-current", "page");
  await drawer.getByRole("link", { name: "How it works" }).click();
  await expect(page).toHaveURL(/\/#how-it-works$/);
  await expect(drawer).toBeHidden();
  await expect(page.getByRole("heading", { name: "How LevUp Projects Works" })).toBeInViewport();

  await menu.click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator("#mobile-menu:modal")).toHaveCount(0);
  await expect(banner.getByRole("button", { name: "Search projects" })).toBeFocused();
  await cart.click();
  await expect(page).toHaveURL(/\/cart$/);
});

test("cart indicator reflects adding and removing an actual project", async ({ page }) => {
  await mockCatalog(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/projects/esp32-smart-irrigation-controller");
  const banner = header(page);
  await expect(banner.getByRole("link", { name: "Cart, 0 items" })).toBeVisible();
  await page.getByRole("button", { name: "Add to Cart" }).click();
  const cart = banner.getByRole("link", { name: "Cart, 1 item" });
  await expect(cart).toBeVisible();
  await cart.click();
  await expect(page).toHaveURL(/\/cart$/);
  await page.getByRole("button", { name: /remove/i }).click();
  await expect(banner.getByRole("link", { name: "Cart, 0 items" })).toBeVisible();
});

test("header fits the requested viewports and the 200% desktop reflow width", async ({ page }) => {
  const widths = [320, 360, 390, 430, 720, 768, 1024, 1280, 1440];
  await page.goto("/");
  const banner = header(page);
  for (const width of widths) {
    await test.step(`${width}px`, async () => {
      await page.setViewportSize({ width, height: 800 });
      await expect(banner.getByRole("link", { name: "LevUp Projects home" })).toBeVisible();
      const controls = await banner.evaluate((element) =>
        Array.from(element.querySelectorAll("a, button"))
          .filter((control) => control.checkVisibility())
          .map((control) => {
            const box = control.getBoundingClientRect();
            return { left: box.left, right: box.right, height: box.height };
          }),
      );
      expect(await banner.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(width);
      expect(
        controls.every(({ left, right, height }) => left >= 0 && right <= width && height >= 34),
      ).toBe(true);
      const account = banner.getByRole("button", { name: "Account", exact: true });
      await expect(account).toHaveAttribute("aria-disabled", "false");
      const brandBox = await banner
        .getByRole("link", { name: "LevUp Projects home" })
        .boundingBox();
      const accountBox = await account.boundingBox();
      expect(
        Math.abs(brandBox!.y + brandBox!.height / 2 - accountBox!.y - accountBox!.height / 2),
      ).toBeLessThan(2);
      await account.click();
      await expect(banner.getByRole("link", { name: "Sign in", exact: false })).toBeInViewport();
      await expect(
        banner.getByRole("link", { name: "Create account", exact: false }),
      ).toBeInViewport();
      await page.keyboard.press("Escape");
      await expect(account).toBeFocused();
      const menu = banner.getByRole("button", { name: "Open menu" });
      if (width <= 1024) {
        await expect(menu).toBeVisible();
        expect((await menu.boundingBox())?.width).toBeGreaterThanOrEqual(44);
      } else {
        await expect(menu).toBeHidden();
        const projects = banner.getByRole("link", { name: "Projects", exact: true });
        await expect(projects).toBeInViewport();
        await expect(projects).toHaveAttribute("href", "/projects");
      }
    });
  }
});
test("How it works stays inside its section on compact screens and at enlarged text size", async ({
  page,
}) => {
  await page.goto("/#how-it-works");
  const section = page.getByRole("region", { name: "How LevUp Projects Works" });
  const steps = section.locator("#how-project-steps");
  for (const [width, height, textSize] of [
    [280, 600, 100],
    [320, 568, 200],
    [390, 844, 100],
    [667, 375, 100],
    [768, 1024, 100],
    [1024, 600, 100],
    [1440, 900, 100],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size + "%";
    }, textSize);
    for (const [label, href] of [
      ["Ready-Made Projects", "/projects"],
      ["Custom Development", "/custom-project"],
    ]) {
      const control = section.getByRole("button", { name: label, exact: true });
      await control.click();
      await expect(control).toHaveAttribute("aria-pressed", "true");
      await expect(steps.getByRole("listitem")).toHaveCount(4);
      await expect(section.getByRole("link")).toHaveAttribute("href", href);
      const fits = await section.evaluate((element) => {
        const frame = element.getBoundingClientRect();
        const next = element.nextElementSibling?.getBoundingClientRect();
        return (
          element.scrollWidth <= element.clientWidth &&
          Array.from(element.querySelectorAll("button, li, a, ol svg")).every((child) => {
            const box = child.getBoundingClientRect();
            return (
              box.left >= frame.left - 1 &&
              box.right <= frame.right + 1 &&
              box.top >= frame.top - 1 &&
              box.bottom <= frame.bottom + 1 &&
              (!next || box.bottom <= next.top + 1)
            );
          })
        );
      });
      expect(fits, label + " at " + width + "px and " + textSize + "% text").toBe(true);
    }
  }
});
