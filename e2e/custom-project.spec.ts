import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("homepage link opens the four-step brief without horizontal overflow", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Request Custom Project" }).first().click();
  await expect(page).toHaveURL(/\/custom-project/);
  await expect(page.getByRole("heading", { name: "Plan your custom build." })).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Request progress" }).getByRole("listitem"),
  ).toHaveText([/Your idea/, /Requirements/, /Planning/, /Contact & review/]);
  await expect(page.getByRole("radio")).toHaveCount(3);
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [1024, 640],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    if (width === 320) {
      const panel = await page
        .getByRole("region", { name: "Project brief", exact: true })
        .boundingBox();
      expect(panel?.y).toBeLessThan(height / 2);
    }
  }
});

test("disciplines preserve optional details across steps and hide irrelevant questions", async ({
  page,
}) => {
  await page.goto("/custom-project");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Project title")).toBeFocused();
  await page.getByLabel("Project title").fill("Garden monitor");
  await page.getByLabel("What do you want to build?").fill("A device to monitor a small garden.");
  await page.getByLabel("What problem should it solve?").fill("I forget to water the plants.");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Project requirements" })).toBeFocused();
  await expect(page.getByLabel("What should the hardware do?")).toHaveCount(0);
  await page.getByText("Technical preferences (optional)", { exact: true }).click();
  await page.getByLabel("Technology preferences").fill("React");
  await page.getByRole("button", { name: "Edit your idea", exact: true }).click();
  await page.getByRole("radio", { name: "Hardware", exact: true }).check();
  await expect(page.getByLabel("Project title")).toHaveAttribute(
    "placeholder",
    "Soil moisture alarm",
  );
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("Preferred platform (optional)")).toHaveCount(0);
  await page.getByLabel("What should the hardware do?").fill("Read the soil moisture.");
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("radio", { name: "Hybrid (Hardware + Software)" }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByLabel("What should the hardware do?")).toHaveValue(
    "Read the soil moisture.",
  );
  await page.getByText("Technical preferences (optional)", { exact: true }).click();
  await expect(page.getByLabel("Technology preferences")).toHaveValue("React");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Project planning" })).toBeFocused();
});

test("beginner can use unknown technical details, recover the draft and review as a guest", async ({
  page,
}) => {
  await page.goto("/custom-project");
  await page.getByLabel("Project title").fill("Houseplant timer");
  await page
    .getByLabel("What do you want to build?")
    .fill("A timer that switches a plant lamp on.");
  await page.getByLabel("What problem should it solve?").fill("I forget to switch it on.");
  await expect
    .poll(() => page.evaluate(() => Boolean(localStorage.getItem("levup_custom_project_draft_v1"))))
    .toBe(true);
  await expect(
    page.getByRole("status").filter({ hasText: "Text draft saved on this device" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Project title")).toHaveValue("Houseplant timer");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel(/let the engineering team recommend/).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Expected timeline").selectOption("not-sure");
  await page.getByLabel("Project purpose").selectOption("Personal");
  await page.getByLabel("Reference files (optional)").setInputFiles({
    name: "not-supported.exe",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("fixture"),
  });
  await expect(page.getByRole("alert")).toContainText("unsupported file format");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Contact & review" })).toBeFocused();
  await page.setViewportSize({ width: 320, height: 640 });
  const footer = page.locator(".brief-footer");
  expect((await footer.boundingBox())?.height).toBeLessThanOrEqual(57);
  await expect(footer.getByRole("button", { name: "Download draft PDF" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Sign in to submit" })).toHaveAttribute(
    "href",
    "/login?next=%2Fcustom-project%3Fresume%3Dreview",
  );
  const draftDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download draft PDF" }).click();
  const draft = await draftDownload;
  expect(draft.suggestedFilename()).toBe("LevUp-Project-Brief-draft.pdf");
  const contents = await readFile((await draft.path())!);
  expect(contents.subarray(0, 5).toString()).toBe("%PDF-");
  expect(contents.toString("latin1")).toMatch(/\/ca 0[.]075\b/);
});

test("desktop brief keeps progress and actions visible while mobile uses the document", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 640 });
  await page.goto("/custom-project");
  await page.getByText("Intended users or reference link (optional)", { exact: true }).click();
  const brief = page.getByRole("region", { name: "Project brief fields" });
  const intro = page.locator(".custom-development-intro");
  const progress = page.getByRole("list", { name: "Request progress" });
  const button = page.getByRole("button", { name: "Continue" });
  expect((await page.locator(".brief-header").boundingBox())?.height).toBeLessThanOrEqual(58);
  expect((await page.locator(".brief-footer").boundingBox())?.height).toBeLessThanOrEqual(57);
  expect((await brief.boundingBox())?.height).toBeGreaterThanOrEqual(380);
  expect(await brief.evaluate((element) => getComputedStyle(element).scrollbarWidth)).toBe("thin");
  await page.evaluate(() => window.scrollTo(0, 0));
  await brief.hover();
  await brief.evaluate((element) => {
    element.scrollTop = 0;
  });
  const pageStart = await page.evaluate(() => window.scrollY);
  const introStart = await intro.boundingBox();
  const progressStart = await progress.boundingBox();
  const buttonStart = await button.boundingBox();
  await page.mouse.wheel(0, 440);
  await expect.poll(() => brief.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(pageStart);
  expect(await intro.boundingBox()).toEqual(introStart);
  expect(await progress.boundingBox()).toEqual(progressStart);
  expect(await button.boundingBox()).toEqual(buttonStart);
  await button.click();
  await expect(page.getByLabel("Project title")).toBeFocused();
  await page.setViewportSize({ width: 390, height: 700 });
  expect(await brief.evaluate((element) => getComputedStyle(element).overflowY)).toBe("visible");
  await button.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});
