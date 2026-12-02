import { expect, test, type Page } from "@playwright/test";
import { assumeCustomer } from "../test-support/customer-database";
import { checkedFile } from "../supabase/functions/resource-files/validation";
import { fixtureEmail, fixturePassword, mockAuth, seedSession } from "./auth-fixture";
import { customerId, workspaceFixture } from "./workspace-fixture";

const createUrl = "**/rest/v1/rpc/submit_support_ticket";
const filesUrl = "**/functions/v1/resource-files";
const ticketPath = "/account/support/tickets";
const pdf = {
  name: "wiring.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.7\nfixture"),
};

async function fillRequest(page: Page, subject: string) {
  const main = page.getByRole("main");
  await main.getByLabel("Issue category").selectOption("Technical assistance");
  await main.getByLabel("Subject", { exact: true }).fill(subject);
  await main
    .getByLabel("Issue description")
    .fill("Please help check the instructions for this project.");
  return main;
}

test("order support returns from sign-in, protects orders, submits once and opens the real ticket", async ({
  page,
}) => {
  await mockAuth(page);
  const workspace = await workspaceFixture(page, { withActivity: true });
  let release!: () => void;
  const hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  let requests = 0;
  await page.route(createUrl, async (route) => {
    requests++;
    await hold;
    return route.fallback();
  });
  await page.route(filesUrl, async (route) => {
    const incoming = route.request();
    const upload = await new Request(incoming.url(), {
      method: "POST",
      headers: { "content-type": incoming.headers()["content-type"] },
      body: incoming.postDataBuffer(),
    }).formData();
    const ticket = String(upload.get("target"));
    const attachment = upload.get("file");
    expect(upload.get("operation")).toBe("upload-support");
    expect(attachment).toBeInstanceOf(File);
    expect(await checkedFile(attachment as File, false)).toBe("application/pdf");
    expect(
      (
        await workspace.db.query("select authorize_resource_file('upload-support',$1) as target", [
          ticket,
        ])
      ).rows,
    ).toEqual([{ target: ticket }]);
    await workspace.db.exec("reset role");
    try {
      await workspace.db.query(
        "insert into support_attachments(ticket_id,author_id,file_name,object_path) values ($1,$2,$3,$4)",
        [ticket, customerId, (attachment as File).name, ticket + "/browser-fixture"],
      );
    } finally {
      await assumeCustomer(workspace.db, customerId);
    }
    return route.fulfill({ status: 201, json: { status: "saved" } });
  });
  try {
    await workspace.db.exec("reset role");
    const another = "e9000000-0000-4000-8000-000000000001";
    await workspace.db.query(
      "insert into auth.users(id,email) values ($1,'another@example.invalid')",
      [another],
    );
    await workspace.db.query(
      "insert into orders(id,user_id,status,subtotal_paise,total_paise) values ('PRIVATE-ORDER',$1,'draft',100,100)",
      [another],
    );
    await assumeCustomer(workspace.db, customerId);
    await page.setViewportSize({ width: 320, height: 780 });
    await page.goto("/resources");
    await page
      .getByRole("complementary", { name: "Need help with an order?" })
      .getByRole("link", { name: "Contact support" })
      .click();
    await expect(page).toHaveURL(/\/resources\/support$/);
    const origin = await page.evaluate(() => performance.timeOrigin);
    await expect(page.getByLabel("Issue category")).toHaveCount(0);
    await page.getByRole("link", { name: "Sign in to open a ticket" }).click();
    await expect(page).toHaveURL(/\/login\?next=/);
    expect(new URL(page.url()).searchParams.get("next")).toBe("/resources/support");
    const main = page.getByRole("main");
    await main.getByLabel("Email address").fill(fixtureEmail);
    await main.getByLabel("Password", { exact: true }).fill(fixturePassword);
    await main.getByRole("button", { name: "Sign In", exact: true }).click();
    await expect(page).toHaveURL(/\/resources\/support$/);

    await fillRequest(page, "Wiring diagram question");
    const orders = main.getByLabel("Related order (optional)");
    const projects = main.getByLabel("Related purchased project (optional)");
    await expect(orders.getByRole("option", { name: /LU-2036/ })).toBeAttached();
    await expect(orders.getByRole("option", { name: /PRIVATE-ORDER/ })).toHaveCount(0);
    await orders.focus();
    await expect(orders).toHaveCSS("outline-width", "2px");
    await page.keyboard.press("Tab");
    await expect(projects).toBeFocused();
    await orders.selectOption("LU-2036");
    await projects.selectOption("LP-1001");
    await main.getByLabel("Attachment (optional)").setInputFiles(pdf);
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 835 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    }
    await main.getByRole("button", { name: "Send request" }).click();
    await expect(main.getByRole("button", { name: "Sending request…" })).toBeDisabled();
    await expect.poll(() => requests).toBe(1);
    await main.locator("form").dispatchEvent("submit");
    release();
    await expect(page).toHaveURL(/\/account\/support\/tickets\/[0-9a-f-]+$/);
    await expect(main.getByRole("heading", { name: "Wiring diagram question" })).toBeVisible();
    await expect(main.getByText("Received · Technical assistance")).toBeVisible();
    await expect(main.getByRole("link", { name: "View order LU-2036" })).toHaveAttribute(
      "href",
      "/dashboard/orders?order=LU-2036",
    );
    await expect(main.getByText("Related project · ESP32 Smart Irrigation System")).toBeVisible();
    await expect(main.getByText("wiring.pdf", { exact: true })).toBeVisible();
    expect(requests).toBe(1);
    expect(await page.evaluate(() => performance.timeOrigin)).toBe(origin);

    const ticketId = new URL(page.url()).pathname.split("/").at(-1);
    await main.getByLabel("Reply", { exact: true }).fill("I checked the wire colours again.");
    await main.getByRole("button", { name: "Send reply" }).click();
    await expect(main.getByText("I checked the wire colours again.")).toBeVisible();
    expect(
      (
        await workspace.db.query(
          "select author_role,body from customer_support_replies where ticket_id=$1",
          [ticketId],
        )
      ).rows,
    ).toEqual([{ author_role: "customer", body: "I checked the wire colours again." }]);
    await main.getByRole("link", { name: "Back to tickets" }).click();
    await expect(page).toHaveURL(new RegExp(ticketPath + "$"));
    await expect(main.getByText(/Wiring diagram question.*Received/)).toBeVisible();
  } finally {
    release();
    await workspace.close();
  }
});

test("network retry reuses the request ID and an attachment error keeps the confirmed ticket", async ({
  page,
}) => {
  await mockAuth(page);
  await seedSession(page);
  const workspace = await workspaceFixture(page);
  const ids: string[] = [];
  await page.route(createUrl, (route) => {
    ids.push(route.request().postDataJSON().request_id);
    if (ids.length === 1)
      return route.fulfill({ status: 503, json: { message: "Private backend detail" } });
    return route.fallback();
  });
  await page.route(filesUrl, (route) =>
    route.fulfill({ status: 503, json: { message: "Storage unavailable" } }),
  );
  try {
    await page.goto("/resources/support");
    const main = await fillRequest(page, "General technical question");
    const upload = main.getByLabel("Attachment (optional)");
    await upload.setInputFiles({ ...pdf, buffer: Buffer.from("invalid content") });
    await main.getByRole("button", { name: "Send request" }).click();
    await expect(main.getByRole("alert")).toContainText("Choose a valid PDF");
    expect(ids).toHaveLength(0);
    await upload.setInputFiles(pdf);
    await main.getByRole("button", { name: "Send request" }).click();
    await expect(main.getByRole("alert")).toContainText("couldn’t confirm your request");
    await expect(main.getByLabel("Subject", { exact: true })).toHaveValue(
      "General technical question",
    );
    await expect(main.getByText("Private backend detail")).toHaveCount(0);
    await main.getByRole("button", { name: "Send request" }).click();
    await expect(main.getByRole("heading", { name: "Ticket created" })).toBeVisible();
    await expect(main.getByRole("status")).toContainText("couldn’t confirm the attachment");
    expect(ids).toHaveLength(2);
    expect(ids[0]).toBe(ids[1]);
    await main.getByRole("link", { name: "Open ticket" }).click();
    await expect(main.getByRole("heading", { name: "General technical question" })).toBeVisible();
    expect(
      (await workspace.db.query("select order_id,project_id from customer_tickets")).rows,
    ).toEqual([{ order_id: null, project_id: null }]);
  } finally {
    await workspace.close();
  }
});

test("support masks unauthorized and missing ticket details and keeps fields after a session error", async ({
  page,
}) => {
  await mockAuth(page);
  await seedSession(page);
  const workspace = await workspaceFixture(page);
  try {
    await workspace.db.exec("reset role");
    const another = "e9000000-0000-4000-8000-000000000002";
    const hidden = "e9000000-0000-4000-8000-000000000003";
    await workspace.db.query(
      "insert into auth.users(id,email) values ($1,'another@example.invalid')",
      [another],
    );
    await workspace.db.query(
      "insert into customer_tickets(id,user_id,topic,subject,body) values ($1,$2,'Other','Private ticket','Private issue description.')",
      [hidden, another],
    );
    await assumeCustomer(workspace.db, customerId);
    for (const ticket of [hidden, "e9000000-0000-4000-8000-000000000004"]) {
      await page.goto(ticketPath + "/" + ticket);
      await expect(page.getByRole("heading", { name: "Ticket unavailable" })).toBeVisible();
      await expect(page.getByText("Private ticket", { exact: true })).toHaveCount(0);
    }
    const attempts: string[] = [];
    await page.route(createUrl, (route) => {
      attempts.push(route.request().postDataJSON().request_id);
      if (attempts.length === 1) return route.fulfill({ status: 401, json: { code: "PGRST301" } });
      return route.fallback();
    });
    await page.goto("/resources/support?topic=order");
    const main = await fillRequest(page, "Keep my request details");
    await main.getByRole("button", { name: "Send request" }).click();
    const alert = main.getByRole("alert");
    await expect(alert).toContainText("Your session has expired");
    const reauthenticate = alert.getByRole("link", { name: "Sign in again" });
    const signIn = await reauthenticate.getAttribute("href");
    expect(new URL(signIn!, page.url()).searchParams.get("next")).toBe(
      "/resources/support?topic=order",
    );
    await expect(main.getByLabel("Subject", { exact: true })).toHaveValue(
      "Keep my request details",
    );
    expect((await workspace.db.query("select id from customer_tickets")).rows).toEqual([]);
    await reauthenticate.click();
    await main.getByLabel("Email address").fill(fixtureEmail);
    await main.getByLabel("Password", { exact: true }).fill(fixturePassword);
    await main.getByRole("button", { name: "Sign In", exact: true }).click();
    await expect(main.getByLabel("Subject", { exact: true })).toHaveValue(
      "Keep my request details",
    );
    await expect(main.getByLabel("Issue description")).toHaveValue(
      "Please help check the instructions for this project.",
    );
    await main.getByRole("button", { name: "Send request" }).click();
    await expect(main.getByRole("heading", { name: "Keep my request details" })).toBeVisible();
    expect(attempts).toEqual([attempts[0], attempts[0]]);
  } finally {
    await workspace.close();
  }
});

test("existing ticket conversations open while the support migration is pending", async ({
  page,
}) => {
  await mockAuth(page);
  await seedSession(page);
  const workspace = await workspaceFixture(page, { withActivity: true });
  try {
    await page.route("**/rest/v1/customer_tickets?**", (route) => {
      const fields = new URL(route.request().url()).searchParams.get("select");
      if (fields?.includes("project_id"))
        return route.fulfill({ status: 400, json: { code: "PGRST200" } });
      return route.fallback();
    });
    await page.goto(ticketPath + "/cd000000-0000-4000-8000-000000000003");
    await expect(page.getByRole("heading", { name: "Kit assembly guide" })).toBeVisible();
    await expect(page.getByText("Your circuit diagram is listed under My projects.")).toBeVisible();
  } finally {
    await workspace.close();
  }
});
