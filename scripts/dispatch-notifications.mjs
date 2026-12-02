import { deliverNext } from "./notification-delivery.mjs";
import postgres from "postgres";
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";

const messaging = getMessaging(
  initializeApp({ credential: applicationDefault(), projectId: "levup-market" }),
);

if (process.argv.includes("--validate-firebase")) {
  try {
    await messaging.send(
      { topic: "levup-config-validation", data: { check: "configuration" } },
      true,
    );
    console.log("Firebase accepted the validation-only request.");
  } catch {
    console.error("Firebase validation failed. Check the worker identity and FCM permissions.");
    process.exitCode = 1;
  }
} else {
  await dispatch();
}

async function dispatch() {
  if (!process.env.NOTIFICATION_DATABASE_URL)
    throw new Error("Configure NOTIFICATION_DATABASE_URL");
  const db = postgres(process.env.NOTIFICATION_DATABASE_URL, {
    ssl: { rejectUnauthorized: true },
    max: 1,
    connect_timeout: 10,
    onnotice: () => {},
  });
  try {
    for (let count = 0; count < 100; count++) {
      const worked = await db.begin((tx) => deliverNext(tx, messaging));
      if (!worked) break;
    }
  } catch {
    console.error(
      "Notification dispatch did not complete. Check database connectivity and worker configuration.",
    );
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}
