import { CircleAlert, Package, SearchX } from "lucide-react";
import { Button } from "@/components/ui/Button";

const messages = {
  empty: {
    icon: Package,
    title: "No projects are currently listed",
    detail: "Published projects will appear here as they become available.",
  },
  filtered: {
    icon: SearchX,
    title: "No projects match your search",
    detail: "Try a different keyword or remove a filter.",
    action: "Clear search and filters",
  },
  error: {
    icon: CircleAlert,
    title: "The catalog couldn’t load",
    detail: "Try refreshing the listings.",
    action: "Try again",
  },
} as const;

export function CatalogStatus({
  kind,
  onAction,
}: {
  kind: keyof typeof messages;
  onAction: () => void;
}) {
  const message = messages[kind];
  const Icon = message.icon;
  return (
    <div
      className="rounded-lg border border-line bg-white px-4 py-9 text-center sm:py-12"
      role={kind === "error" ? "alert" : undefined}
    >
      <span className="mx-auto grid size-11 place-items-center rounded-md bg-mineral text-alloy">
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.6} />
      </span>
      <h2 className="mt-3 font-display text-xl font-extrabold text-alloy sm:text-2xl">
        {message.title}
      </h2>
      <p className="mt-2 text-sm text-muted">{message.detail}</p>
      {"action" in message && (
        <Button
          onClick={onAction}
          variant="outline"
          size="md"
          className="mt-4 min-h-11 motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          {message.action}
        </Button>
      )}
    </div>
  );
}

export function CatalogLoadingState({ view }: { view: "grid" | "list" }) {
  return (
    <div
      className={view === "grid" ? "catalog-grid" : "catalog-list"}
      aria-label="Loading projects"
      aria-busy="true"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="catalog-card overflow-hidden rounded-lg border border-line bg-white"
          aria-hidden="true"
        >
          <figure className="aspect-4/3 bg-mineral-deep motion-safe:animate-pulse" />
          <div className="space-y-3 p-4 motion-safe:animate-pulse">
            <div className="h-3 w-1/3 rounded bg-mineral-deep" />
            <div className="h-8 w-4/5 rounded bg-mineral-deep" />
            <div className="h-8 rounded bg-mineral-deep" />
            <div className="h-5 w-2/5 rounded bg-mineral-deep" />
            <div className="h-10 border-t border-line" />
          </div>
        </div>
      ))}
    </div>
  );
}
