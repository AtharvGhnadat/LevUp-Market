import { deleteToken, getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import { firebaseConfig, getFirebaseApp } from "@/lib/firebase";
import { getSupabaseClient } from "@/lib/supabase";
import workerUrl from "./messaging.worker?worker&url";
const key = "levup-push-device-owner";
const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
export async function pushSupported() {
  return Boolean(
    firebaseConfig.apiKey && vapidKey && window.isSecureContext && (await isSupported()),
  );
}
export function deviceEnabled(owner: string) {
  return (
    localStorage.getItem(key) === owner &&
    typeof Notification !== "undefined" &&
    Notification.permission === "granted"
  );
}
async function currentToken() {
  const registration = await navigator.serviceWorker.register(workerUrl, {
    type: "module",
    scope: new URL("./levup-push/", new URL(workerUrl, location.href)).pathname,
  });
  if (!registration.active) {
    const worker = registration.installing ?? registration.waiting;
    if (!worker) throw new Error("Notification worker is unavailable");
    await new Promise<void>((resolve, reject) => {
      const finish = (ok: boolean) => {
        clearTimeout(timer);
        worker.removeEventListener("statechange", check);
        if (ok) resolve();
        else reject(new Error("Notification worker could not start"));
      };
      const check = () => {
        if (worker.state === "activated") finish(true);
        if (worker.state === "redundant") finish(false);
      };
      const timer = setTimeout(() => finish(false), 15000);
      worker.addEventListener("statechange", check);
      check();
    });
  }
  return getToken(getMessaging(getFirebaseApp()), {
    vapidKey,
    serviceWorkerRegistration: registration,
  });
}
async function associate(token: string, enabled: boolean, signal?: AbortSignal) {
  const request = getSupabaseClient().rpc("set_push_device", {
    device_token: token,
    enabled,
  });
  const { error } = await (signal ? request.abortSignal(signal) : request);
  if (error) throw new Error("Device registration failed");
}
export async function enableDevice(owner: string) {
  if ((await Notification.requestPermission()) !== "granted")
    throw new Error("Browser permission is off. You can change it in site settings.");
  if (localStorage.getItem(key) && localStorage.getItem(key) !== owner) {
    await currentToken();
    await deleteToken(getMessaging(getFirebaseApp()));
  }
  await refreshDevice(owner);
  window.dispatchEvent(new Event("levup:push-consent"));
}
export async function refreshDevice(owner: string) {
  const token = await currentToken();
  await associate(token, true);
  localStorage.setItem(key, owner);
}
export async function disableDevice(owner: string, signal?: AbortSignal) {
  if (localStorage.getItem(key) !== owner) return;
  try {
    if (Notification.permission === "granted") {
      const token = await currentToken();
      if (!signal?.aborted && localStorage.getItem(key) === owner) {
        await associate(token, false, signal);
      }
    }
  } finally {
    if (!signal?.aborted && localStorage.getItem(key) === owner) {
      await deleteToken(getMessaging(getFirebaseApp()));
      if (localStorage.getItem(key) === owner) {
        localStorage.removeItem(key);
        window.dispatchEvent(new Event("levup:push-consent"));
      }
    }
  }
}
export function listenForPush(reload: () => void) {
  return onMessage(getMessaging(getFirebaseApp()), reload);
}
