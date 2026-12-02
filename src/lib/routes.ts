const base = import.meta.env.BASE_URL.replace(/\/$/, "");
export const appNavigationEvent = "levup:app-navigation";

/** Prefix an app route with the deployment base path. */
export function to(path: string): string {
  return `${base}${path}`;
}

/** Current app route with the deployment base path and trailing slash removed. */
export function currentRoute(): string {
  let path = window.location.pathname;
  if (base && path.startsWith(base)) path = path.slice(base.length);
  return path.replace(/\/+$/, "") || "/";
}

export function pushAppLocation(href: string) {
  const url = new URL(href, window.location.href);
  if (url.href === window.location.href) return;
  window.history.pushState(null, "", url);
  window.dispatchEvent(new Event(appNavigationEvent));
  window.scrollTo({ top: 0, behavior: "instant" });
  requestAnimationFrame(() => document.getElementById("main")?.focus({ preventScroll: true }));
}

export function replaceAppLocation(href: string) {
  const oldURL = window.location.href;
  const url = new URL(href, oldURL);
  if (url.href === oldURL) return;
  const started = performance.now();
  const oldHash = window.location.hash;
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(appNavigationEvent));
  if (oldHash !== url.hash) {
    window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: url.href }));
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  requestAnimationFrame(() => {
    document.getElementById("main")?.focus({ preventScroll: true });
    performance.measure?.("levup.auth.navigation.frame", { start: started });
  });
}
