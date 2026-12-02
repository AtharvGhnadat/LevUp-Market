import { to } from "@/lib/routes";

type CatalogPosition = {
  url: string;
  slug: string;
  pageScroll: number;
  resultsScroll: number;
};

const storageKey = "levup-catalog-position";

function validPosition(value: unknown): value is CatalogPosition {
  if (!value || typeof value !== "object") return false;
  const position = value as Partial<CatalogPosition>;
  return (
    typeof position.url === "string" &&
    (position.url === to("/projects") || position.url.startsWith(`${to("/projects")}?`)) &&
    typeof position.slug === "string" &&
    Number.isFinite(position.pageScroll) &&
    Number.isFinite(position.resultsScroll)
  );
}

function storedPosition() {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    return validPosition(value) ? value : null;
  } catch {
    return null;
  }
}

export function rememberCatalogPosition(slug: string, results: HTMLElement | null) {
  const position: CatalogPosition = {
    url: location.pathname + location.search,
    slug,
    pageScroll: window.scrollY,
    resultsScroll: results?.scrollTop ?? 0,
  };
  history.replaceState({ ...history.state, catalogPosition: position }, "");
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(position));
  } catch {
    // Browser Back can still use its own history entry.
  }
}

export function readCatalogPosition() {
  const params = new URLSearchParams(location.search);
  const explicitReturn = params.get("resumeCatalog") === "1";
  params.delete("resumeCatalog");
  const query = params.toString();
  const current = `${location.pathname}${query ? `?${query}` : ""}`;
  const position: unknown = explicitReturn ? storedPosition() : history.state?.catalogPosition;
  return validPosition(position) && position.url === current ? position : null;
}

export function catalogReturnPath(slug: string) {
  const position = storedPosition();
  if (position?.slug !== slug || new URLSearchParams(location.search).get("fromCatalog") !== "1") {
    return to("/projects");
  }
  const url = new URL(position.url, location.origin);
  url.searchParams.set("resumeCatalog", "1");
  return url.pathname + url.search;
}
