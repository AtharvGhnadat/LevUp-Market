/// <reference lib="webworker" />
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw";
import { getFirebaseApp } from "../lib/firebase";
import { to } from "../lib/routes";
const worker = globalThis as unknown as ServiceWorkerGlobalScope;
const inbox = new URL(to("/dashboard/notifications"), worker.location.origin).href;
worker.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await worker.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = windows.find((w) => w.url === inbox);
      if (existing) await existing.focus();
      else await worker.clients.openWindow(inbox);
    })(),
  );
});
onBackgroundMessage(getMessaging(getFirebaseApp()), (payload) => {
  if (!payload.data?.notificationId) return;
  return worker.registration.showNotification("LevUp Projects", {
    body: "You have a workspace update.",
    tag: "levup-" + payload.data.notificationId,
  });
});
