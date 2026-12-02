// Exercises the built worker in Chromium with a local push event and no FCM recipient.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const worker = (await readdir("dist/assets")).find((file) =>
  /^messaging\.worker-.*\.js$/.test(file),
);
assert.ok(worker, "Build the web application first");
const code = await readFile("dist/assets/" + worker);
const server = createServer((request, response) => {
  if (request.url === "/assets/" + worker) {
    response.setHeader("Content-Type", "application/javascript");
    response.end(code);
  } else {
    response.setHeader("Content-Type", "text/html");
    response.end("<title>Isolated worker test</title>");
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  const origin = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch();
  const context = await browser.newContext({ permissions: ["notifications"] });
  const page = await context.newPage();
  await page.goto(origin);
  const ready = context.waitForEvent("serviceworker", { timeout: 15000 });
  await page.evaluate(async (script) => {
    await navigator.serviceWorker.register("/assets/" + script, {
      type: "module",
      scope: "/assets/levup-push/",
    });
  }, worker);
  const sw = await ready;
  await page.goto("about:blank");
  // Capture the browser API call. Headless Chromium has no operating-system notification surface.
  const alert = await sw.evaluate(async () => {
    for (let i = 0; i < 100 && !self.registration.active; i++)
      await new Promise((r) => setTimeout(r, 50));
    let shown;
    Object.defineProperty(self.registration, "showNotification", {
      value: async (title, options) => {
        shown = { title, ...options };
      },
    });
    const promises = [];
    const event = new PushEvent("push", {
      data: JSON.stringify({
        from: "fixture",
        fcmMessageId: "fixture",
        data: { notificationId: "42" },
      }),
    });
    Object.defineProperty(event, "waitUntil", { value: (p) => promises.push(p) });
    self.dispatchEvent(event);
    await Promise.all(promises);
    return shown;
  });
  assert.equal(alert?.tag, "levup-42");
  assert.equal(alert.title, "LevUp Projects");
  console.log(
    "Built worker registered and requested display of the isolated workspace notification.",
  );
} finally {
  await browser?.close();
  server.close();
}
