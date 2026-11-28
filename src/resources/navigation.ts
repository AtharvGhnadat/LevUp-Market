import { useSyncExternalStore } from "react";
import { currentRoute, to } from "@/lib/routes";

const appNavigationEvent = "levup:app-navigation";
const currentSearch = () => window.location.search;

function subscribe(notify: () => void) {
  window.addEventListener(appNavigationEvent, notify);
  window.addEventListener("popstate", notify);
  return () => {
    window.removeEventListener(appNavigationEvent, notify);
    window.removeEventListener("popstate", notify);
  };
}

export function useRoutePath() {
  return useSyncExternalStore(subscribe, currentRoute);
}

export function useResourceSearch() {
  return useSyncExternalStore(subscribe, currentSearch);
}

export function resourceNavCurrent(path: string) {
  if (path === "/resources") return "page";
  if (path.startsWith("/resources/") || ["/docs", "/faq", "/contact"].includes(path))
    return "location";
  return undefined;
}

export function navigateResource(href: string) {
  const destination = to(href);
  const url = new URL(destination, location.href);
  if (url.href === location.href) return;
  const changedPath = url.pathname !== location.pathname;
  history.pushState(null, "", destination);
  window.dispatchEvent(new Event(appNavigationEvent));
  if (changedPath) {
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() => document.getElementById("main")?.focus({ preventScroll: true }));
  }
}
