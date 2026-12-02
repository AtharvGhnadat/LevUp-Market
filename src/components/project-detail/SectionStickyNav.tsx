import { ShoppingCart } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatExactPrice } from "@/lib/format";

export type SectionTab = {
  id: string;
  label: string;
};

export type StickyQuickAction = {
  visible: boolean;
  editionName?: string;
  totalPaise: number;
  canPurchase: boolean;
  isAdding: boolean;
  isAlreadyInCart: boolean;
  onAddToCart: () => void;
};

type SectionStickyNavProps = {
  tabs: SectionTab[];
  quickAction?: StickyQuickAction;
};

export function SectionStickyNav({ tabs, quickAction }: SectionStickyNavProps) {
  const navRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const scrollLockedRef = useRef(false);
  const lockTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
    };
  }, []);

  const [activeId, setActiveId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash && tabs.some((t) => t.id === hash)) return hash;
    }
    return tabs[0]?.id ?? "";
  });

  const tabsRef = useRef(tabs);
  const didInitialHashScrollRef = useRef(false);
  useEffect(() => {
    tabsRef.current = tabs;
  }, [tabs]);

  const activeIdRef = useRef(activeId);
  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const [indicator, setIndicator] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  const safeActiveId = tabs.some((tab) => tab.id === activeId) ? activeId : (tabs[0]?.id ?? "");

  // Dynamically measure sticky bar height so headings keep clean scroll-margin-top
  useLayoutEffect(() => {
    const navEl = navRef.current;
    const container = navEl?.closest("[data-detail-root]") as HTMLElement | null;
    if (!navEl || !container) return;

    const updateNavHeight = () => {
      container.style.setProperty(
        "--detail-nav-height",
        `${Math.round(navEl.getBoundingClientRect().height)}px`,
      );
    };
    updateNavHeight();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateNavHeight);
    observer.observe(navEl);
    return () => observer.disconnect();
  }, [tabs.length]);

  // Align active Volt underline and keep mobile scroller tab centered cleanly
  useLayoutEffect(() => {
    const updateIndicator = () => {
      const activeEl = tabRefs.current[safeActiveId];
      const scrollerEl = scrollerRef.current;
      if (!activeEl || !scrollerEl) {
        setIndicator({ left: 0, width: 0 });
        return;
      }
      setIndicator({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
      });

      if (scrollerEl.scrollWidth > scrollerEl.clientWidth + 2) {
        const targetLeft =
          activeEl.offsetLeft - scrollerEl.clientWidth / 2 + activeEl.offsetWidth / 2;
        const clamped = Math.max(0, Math.min(targetLeft, scrollerEl.scrollWidth));
        const reduced =
          typeof window !== "undefined" &&
          window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        scrollerEl.scrollTo?.({
          left: clamped,
          behavior: reduced ? "auto" : "smooth",
        });
      }
    };

    updateIndicator();

    if (typeof ResizeObserver === "undefined" || !scrollerRef.current) return;
    const observer = new ResizeObserver(updateIndicator);
    observer.observe(scrollerRef.current);
    return () => observer.disconnect();
  }, [safeActiveId, tabs]);

  // Track visible section via scroll position & IntersectionObserver while respecting click lock
  useEffect(() => {
    if (tabs.length === 0) return;

    const elements = tabs
      .map((tab) => document.getElementById(tab.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const syncActiveSection = () => {
      if (scrollLockedRef.current) return;

      const stickyBottom =
        (document.querySelector(".market-header")?.getBoundingClientRect().height ?? 68) +
        (navRef.current?.getBoundingClientRect().height ?? 44) +
        16;
      const readingLine = stickyBottom + Math.min(200, Math.round(window.innerHeight * 0.25));

      const positions = tabs
        .map((tab) => {
          const el = document.getElementById(tab.id);
          if (!el) return null;
          const rect = el.getBoundingClientRect();
          if (rect.height === 0 && rect.top === 0) return null;
          return { id: tab.id, top: rect.top };
        })
        .filter((item): item is { id: string; top: number } => item !== null);

      if (positions.length === 0) return;

      const atPageBottom =
        window.scrollY > 40 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;

      if (atPageBottom) {
        const lastTop = positions[positions.length - 1].top;
        const bottomBand = positions.filter((item) => Math.abs(item.top - lastTop) <= 24);
        if (bottomBand.some((item) => item.id === activeIdRef.current)) return;
        const last = bottomBand[bottomBand.length - 1];
        if (last) setActiveId(last.id);
        return;
      }

      let matchedTop = positions[0].top;
      for (const item of positions) {
        if (item.top <= readingLine) {
          matchedTop = item.top;
        }
      }

      const activeBand = positions.filter((item) => Math.abs(item.top - matchedTop) <= 24);
      if (activeBand.some((item) => item.id === activeIdRef.current)) {
        return;
      }

      const next = activeBand[0];
      if (next) {
        setActiveId(next.id);
      }
    };

    const frame = window.requestAnimationFrame(syncActiveSection);

    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(syncActiveSection, {
        threshold: [0, 0.2, 0.5],
      });
      for (const el of elements) {
        observer.observe(el);
      }
    }

    window.addEventListener("scroll", syncActiveSection, { passive: true });
    window.addEventListener("resize", syncActiveSection, { passive: true });

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", syncActiveSection);
      window.removeEventListener("resize", syncActiveSection);
    };
  }, [tabs]);

  // Initial deep link & browser Back/Forward history navigation support
  useEffect(() => {
    const syncFromHash = (animate: boolean) => {
      const hash = window.location.hash.replace(/^#/, "");
      if (!hash || !tabsRef.current.some((tab) => tab.id === hash)) return;
      const target = document.getElementById(hash);
      if (!target) return;

      const reduced =
        !animate || Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
      setActiveId(hash);
      scrollLockedRef.current = true;
      if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
      lockTimerRef.current = window.setTimeout(
        () => {
          scrollLockedRef.current = false;
        },
        reduced ? 50 : 650,
      );
      target.scrollIntoView?.({ behavior: reduced ? "auto" : "smooth", block: "start" });
    };

    let initialFrame = 0;
    if (!didInitialHashScrollRef.current && window.location.hash) {
      initialFrame = window.requestAnimationFrame(() => {
        didInitialHashScrollRef.current = true;
        syncFromHash(false);
      });
    } else {
      didInitialHashScrollRef.current = true;
    }

    const onHashOrPop = () => syncFromHash(true);
    window.addEventListener("hashchange", onHashOrPop);
    window.addEventListener("popstate", onHashOrPop);
    return () => {
      if (initialFrame) window.cancelAnimationFrame(initialFrame);
      window.removeEventListener("hashchange", onHashOrPop);
      window.removeEventListener("popstate", onHashOrPop);
    };
  }, []);

  function navigateToSection(id: string, event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const target = document.getElementById(id);
    if (!target) return;

    const reduced = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    setActiveId(id);
    scrollLockedRef.current = true;
    if (lockTimerRef.current) window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = window.setTimeout(
      () => {
        scrollLockedRef.current = false;
      },
      reduced ? 50 : 650,
    );

    target.scrollIntoView?.({ behavior: reduced ? "auto" : "smooth", block: "start" });

    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, "", `#${id}`);
    }
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLAnchorElement>) {
    let targetIndex = -1;
    if (event.key === "ArrowRight") targetIndex = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") targetIndex = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") targetIndex = 0;
    else if (event.key === "End") targetIndex = tabs.length - 1;

    if (targetIndex === -1) return;
    event.preventDefault();
    const nextTab = tabs[targetIndex];
    if (!nextTab) return;
    tabRefs.current[nextTab.id]?.focus({ preventScroll: true });
  }

  return (
    <nav
      ref={navRef}
      aria-label="Project sections"
      data-testid="section-sticky-nav"
      className="sticky top-[var(--detail-header-height,4rem)] z-30 -mx-4 border-b border-line bg-mineral px-4 shadow-[0_2px_10px_rgb(32_55_53/0.04)] [overflow-anchor:none] sm:mx-0 sm:px-0"
    >
      <div className="flex items-center justify-between gap-4">
        <div
          ref={scrollerRef}
          className="scrollbar-none relative flex min-w-0 flex-1 items-center justify-start gap-2 overflow-x-auto pr-5 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:gap-5 sm:pr-0 sm:[mask-image:none] lg:gap-6"
        >
          {tabs.map((tab, index) => {
            const isActive = safeActiveId === tab.id;
            return (
              <a
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                href={`#${tab.id}`}
                aria-current={isActive ? "location" : undefined}
                onClick={(event) => navigateToSection(tab.id, event)}
                onKeyDown={(event) => handleKeyDown(index, event)}
                className={cn(
                  "relative flex min-h-[48px] shrink-0 items-center px-1.5 font-sans text-xs whitespace-nowrap transition-colors duration-180 active:translate-y-px sm:px-2 lg:text-sm motion-reduce:transition-none",
                  "focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-volt-action",
                  isActive ? "font-semibold text-alloy" : "font-medium text-muted hover:text-alloy",
                )}
              >
                {tab.label}
                {indicator.width === 0 && isActive && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-volt-action"
                  />
                )}
              </a>
            );
          })}

          {indicator.width > 0 && (
            <span
              aria-hidden="true"
              data-testid="section-nav-indicator"
              style={{
                width: `${indicator.width}px`,
                transform: `translateX(${indicator.left}px)`,
              }}
              className="pointer-events-none absolute bottom-0 left-0 h-[2.5px] rounded-full bg-volt-action transition-[transform,width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            />
          )}
        </div>

        {quickAction?.visible && quickAction.canPurchase && (
          <div
            data-testid="sticky-quick-purchase"
            className="hidden shrink-0 items-center gap-3 py-1 transition-opacity duration-200 lg:flex motion-reduce:transition-none"
          >
            <div className="text-right leading-tight">
              <p className="font-sans text-xs font-medium text-muted">
                {quickAction.editionName ?? "Pro"} Edition
              </p>
              <p className="font-display text-sm font-semibold text-alloy tabular-nums">
                {formatExactPrice(quickAction.totalPaise)}
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              disabled={quickAction.isAdding}
              onClick={quickAction.onAddToCart}
              className="btn-shine h-9 px-3.5 text-xs"
            >
              <ShoppingCart aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
              {quickAction.isAdding
                ? "Adding…"
                : quickAction.isAlreadyInCart
                  ? "Update Cart"
                  : "Add to Cart"}
            </Button>
          </div>
        )}
      </div>
    </nav>
  );
}
