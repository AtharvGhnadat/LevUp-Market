import { ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatExactPrice } from "@/lib/format";

type MobilePurchaseBarProps = {
  editionName: string;
  totalPaise: number;
  canPurchase: boolean;
  heroActionRef: React.RefObject<HTMLDivElement | null>;
  onAddToCart: () => void;
};

export function MobilePurchaseBar({
  editionName,
  totalPaise,
  canPurchase,
  heroActionRef,
  onAddToCart,
}: MobilePurchaseBarProps) {
  const [scrolledPastHeroAction, setScrolledPastHeroAction] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const heroTarget = heroActionRef.current;
    const footerTarget = document.querySelector("footer");
    if (!heroTarget) return;

    const updateVisibility = () => {
      const heroRect = heroTarget.getBoundingClientRect();
      setScrolledPastHeroAction(heroRect.height > 0 && heroRect.bottom < 80);

      if (footerTarget) {
        const footerRect = footerTarget.getBoundingClientRect();
        setFooterVisible(footerRect.height > 0 && footerRect.top < window.innerHeight - 16);
      }
    };

    updateVisibility();

    let frame = 0;
    const onScrollOrResize = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        updateVisibility();
      });
    };

    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(updateVisibility, { threshold: [0, 0.1, 1] });
      observer.observe(heroTarget);
      if (footerTarget) observer.observe(footerTarget);
    }

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      observer?.disconnect();
    };
  }, [heroActionRef]);

  if (!canPurchase || !scrolledPastHeroAction || footerVisible) return null;

  return (
    <div
      data-testid="mobile-purchase-bar"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgb(32_55_53/0.08)] backdrop-blur lg:hidden"
    >
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-display text-xs font-medium text-muted">
            {editionName} Edition
          </p>
          <p className="font-display text-base font-bold text-alloy tabular-nums">
            {formatExactPrice(totalPaise)}
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={onAddToCart} className="btn-shine shrink-0">
          <ShoppingCart aria-hidden="true" className="h-3.5 w-3.5" />
          Add to Cart
        </Button>
      </div>
    </div>
  );
}
