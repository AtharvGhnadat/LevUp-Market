import { useEffect } from "react";
import { pushAppLocation } from "./routes";
function findAnchor(hash: string) {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

function revealAnchor(target: HTMLElement, behavior: ScrollBehavior) {
  if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior });
}

export function usePageAnchors() {
  useEffect(() => {
    function follow(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      const anchor =
        event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!anchor || anchor.target || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href);
      if (anchor.hasAttribute("data-app-navigation") && url.origin === location.origin) {
        event.preventDefault();
        pushAppLocation(url.href);
        return;
      }
      if (
        url.origin !== location.origin ||
        url.pathname !== location.pathname ||
        url.search !== location.search ||
        !url.hash
      )
        return;
      const target = findAnchor(url.hash);
      if (!target) return;
      event.preventDefault();
      const oldURL = location.href;
      if (url.hash !== location.hash) {
        history.pushState(history.state, "", url);
        window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: url.href }));
      }
      revealAnchor(target, target.id === "main" ? "instant" : "auto");
    }

    // The browser can attempt the initial fragment jump before React renders the target.
    const initial = location.hash ? findAnchor(location.hash) : null;
    if (initial) revealAnchor(initial, "instant");

    document.addEventListener("click", follow);
    return () => document.removeEventListener("click", follow);
  }, []);
}
