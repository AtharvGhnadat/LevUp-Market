import { expect, test, type Page } from "@playwright/test";
import {
  fixtureEmail,
  fixtureGoogleIdToken,
  fixtureGoogleUserId,
  fixtureName,
  fixturePassword,
  fixtureUserId,
  mockAuth,
  mockFirebasePopup,
  seedSession,
} from "./auth-fixture";

test.describe.configure({ timeout: 60_000 });

async function fillCredentials(page: Page) {
  const form = page.getByRole("main").locator("form");
  await form.getByLabel("Password", { exact: true }).fill(fixturePassword);
  await form.getByLabel("Email address").fill(fixtureEmail);
  return form;
}

for (const [kind, path, owner] of [
  ["new", "/signup", fixtureGoogleUserId],
  ["returning", "/login", fixtureUserId],
] as const) {
  test(`${kind} Google user opens the Supabase-owned profile without a document reload`, async ({
    page,
  }) => {
    if (kind === "returning") await page.setViewportSize({ width: 390, height: 844 });
    await mockFirebasePopup(page);
    const calls = await mockAuth(page, { google: kind });
    const profileOwners: Array<string | null> = [];
    await page.route("**/__auth-fixture/rest/v1/**", (route) => {
      const url = new URL(route.request().url());
      if (!url.pathname.endsWith("/profiles")) return route.fulfill({ json: [] });
      profileOwners.push(url.searchParams.get("id"));
      return route.fulfill({
        json: { id: owner, full_name: fixtureName, preferred_categories: [] },
      });
    });

    await page.goto(`${path}?next=%2Faccount%2Fprofile`, { waitUntil: "domcontentloaded" });
    const documents: string[] = [];
    page.on("request", (request) => {
      if (request.isNavigationRequest()) documents.push(request.resourceType());
    });
    await page.getByRole("button", { name: "Continue with Google" }).click();
    await expect(page).toHaveURL(/\/account\/profile$/);
    await expect(page.getByRole("main").getByLabel("Full name")).toHaveValue(fixtureName);
    expect(profileOwners).toEqual([`eq.${owner}`]);
    expect(documents).toEqual([]);
    const exchange = calls.filter(({ grantType }) => grantType === "id_token");
    expect(exchange).toHaveLength(1);
    expect(exchange[0]?.payload).toMatchObject({
      provider: "google",
      id_token: fixtureGoogleIdToken,
    });
    expect(calls.filter(({ endpoint }) => endpoint === "user")).toHaveLength(1);

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("main").getByLabel("Full name")).toHaveValue(fixtureName);
    expect(calls.filter(({ grantType }) => grantType === "id_token")).toHaveLength(1);
  });
}

test("Google cancellation and a rejected handoff keep email and retry available", async ({
  page,
}) => {
  await mockFirebasePopup(page, ["auth/popup-closed-by-user"]);
  const calls = await mockAuth(page, { google: "reject" });
  await page.goto("/login?next=%2Faccount");
  const google = page.getByRole("button", { name: "Continue with Google" });
  await google.click();
  await expect(page.getByRole("alert")).toContainText("Google sign-in was cancelled");
  expect(calls.filter(({ grantType }) => grantType === "id_token")).toHaveLength(0);
  await google.click();
  await expect(page.getByRole("alert")).toContainText("rejected the Google client ID");
  await expect(page).toHaveURL(/\/login\?next=/);
  expect(calls.filter(({ grantType }) => grantType === "id_token")).toHaveLength(1);
  const form = await fillCredentials(page);
  await form.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page.getByRole("main").getByText(fixtureEmail)).toBeVisible();
});

test("Google exchange without an authorized session stays on sign in", async ({ page }) => {
  await mockFirebasePopup(page);
  const calls = await mockAuth(page, { google: "returning", revokeUser: true });
  await page.goto("/login?next=%2Faccount");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page.getByRole("alert")).toContainText("couldn’t establish your LevUp session");
  await expect(page).toHaveURL(/\/login\?next=/);
  expect(calls.filter(({ endpoint }) => endpoint === "logout")).toHaveLength(1);
  expect(await page.evaluate(() => localStorage.getItem("sb-localhost-auth-token"))).toBeNull();
});

test("mobile password sign-in excludes overlapping password and Google submissions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockFirebasePopup(page);
  let release!: () => void;
  const delayPassword = new Promise<void>((resolve) => {
    release = resolve;
  });
  const calls = await mockAuth(page, { delayPassword });
  await page.goto("/login?next=%2Faccount");
  const form = await fillCredentials(page);
  try {
    await form.evaluate((element) => {
      const form = element as HTMLFormElement;
      const google = Array.from(form.querySelectorAll("button")).find((btn) =>
        btn.textContent?.includes("Continue with Google"),
      );
      form.requestSubmit();
      google?.click();
      form.requestSubmit();
    });
    await expect(form.getByRole("button", { name: "Signing in…" })).toBeDisabled();
    await expect(form.getByRole("button", { name: "Continue with Google" })).toBeDisabled();
    await expect
      .poll(() => calls.filter(({ grantType }) => grantType === "password").length)
      .toBe(1);
    expect(calls.filter(({ grantType }) => grantType === "id_token")).toHaveLength(0);
  } finally {
    release();
  }
  await expect(page.getByRole("main").getByText(fixtureEmail)).toBeVisible();
});

test("unconfirmed password login offers a neutral confirmation retry", async ({ page }) => {
  await mockAuth(page, { unconfirmedPassword: true });
  await page.goto("/login?next=%2Faccount");
  const form = await fillCredentials(page);
  await form.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Confirm your email before signing in");
  await expect(page.getByRole("link", { name: "Resend confirmation email" })).toBeVisible();
});

test("confirmation retains the original PKCE verifier when a newer email flow starts", async ({
  page,
}) => {
  const calls = await mockAuth(page, { strictPkce: true });
  await page.goto("/signup?next=%2Faccount");
  const form = await fillCredentials(page);
  await form.getByLabel("Full name").fill(fixtureName);
  await form.getByLabel("Confirm password", { exact: true }).fill(fixturePassword);
  await form.getByRole("button", { name: "Create Account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  const flowId = await page.evaluate(() => {
    const flows = JSON.parse(
      localStorage.getItem("sb-localhost-auth-token-flows-code-verifier") ?? "[]",
    );
    return flows[0] as string;
  });
  expect(flowId).toMatch(/^[0-9a-f]{32}$/);
  await page.goto("/forgot-password");
  await page.getByLabel("Email address").fill(fixtureEmail);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  await page.goto(`/auth/callback?code=verify-email-fixture&sb_flow_id=${flowId}`);
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("main").getByText(fixtureEmail)).toBeVisible();
  expect(calls.filter(({ grantType }) => grantType === "pkce")).toHaveLength(1);
});

test("SDK refresh restores an expired session and sign-out reaches another tab", async ({
  page,
  context,
}) => {
  await seedSession(page, { expired: true });
  const calls = await mockAuth(page);
  await page.goto("/account", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("main").getByText(fixtureEmail)).toBeVisible({ timeout: 15_000 });
  expect(calls.filter(({ grantType }) => grantType === "refresh_token")).toHaveLength(1);
  const secondTab = await context.newPage();
  await mockAuth(secondTab);
  await secondTab.goto("/account", { waitUntil: "domcontentloaded" });
  await expect(secondTab.getByRole("main").getByText(fixtureEmail)).toBeVisible({
    timeout: 15_000,
  });

  await page.getByRole("main").getByRole("button", { name: "Sign Out", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(secondTab).toHaveURL(/\/login\?next=%2Faccount/);
  await expect(secondTab.getByRole("main").getByText(fixtureEmail)).toHaveCount(0);
});
