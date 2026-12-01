import { ChevronLeft, ChevronRight, Cpu, Maximize2, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ProjectMediaItem } from "@/catalog/project-detail-repository";
import { cn } from "@/lib/cn";
import { unsplash, unsplashSrcSet } from "@/lib/image";

type ProjectGalleryProps = {
  title: string;
  technologies: string[];
  media: ProjectMediaItem[];
  fallbackImageId?: string;
};

function resolvedMediaSrc(item: ProjectMediaItem, width: number) {
  if (item.imageUrl) {
    return { src: item.imageUrl, srcSet: undefined, sizes: undefined };
  }
  if (item.imageId) {
    return {
      src: unsplash(item.imageId, width),
      srcSet: unsplashSrcSet(item.imageId, [700, 1100, 1400]),
      sizes: "(min-width:1280px) 620px, (min-width:1024px) 50vw, 100vw",
    };
  }
  return null;
}

export function ProjectGallery({
  title,
  technologies,
  media,
  fallbackImageId,
}: ProjectGalleryProps) {
  const effectiveMedia: ProjectMediaItem[] =
    media.length > 0
      ? media
      : fallbackImageId
        ? [
            {
              id: "category-fallback",
              imageId: fallbackImageId,
              altText: `${title} engineering hardware overview`,
              caption: title,
              focusPosition: "50% 50%",
              sortOrder: 1,
              isPrimary: true,
            },
          ]
        : [];

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loadedIds, setLoadedIds] = useState<Set<string>>(() => new Set());
  const [failedIds, setFailedIds] = useState<Set<string>>(() => new Set());
  const [viewerOpen, setViewerOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const mainImgRef = useRef<HTMLImageElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const hasMultiple = effectiveMedia.length > 1;
  const boundedIndex =
    effectiveMedia.length > 0 ? Math.min(selectedIndex, effectiveMedia.length - 1) : 0;
  const activeItem = effectiveMedia[boundedIndex];
  const activeSource =
    activeItem && !failedIds.has(activeItem.id) ? resolvedMediaSrc(activeItem, 1100) : null;
  const isLoaded = activeItem ? loadedIds.has(activeItem.id) : false;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (viewerOpen && !dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    if (!viewerOpen && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [viewerOpen]);

  useEffect(() => {
    if (!viewerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" && hasMultiple) {
        setZoomed(false);
        setSelectedIndex((current) => (current + 1) % effectiveMedia.length);
      } else if (event.key === "ArrowLeft" && hasMultiple) {
        setZoomed(false);
        setSelectedIndex(
          (current) => (current - 1 + effectiveMedia.length) % effectiveMedia.length,
        );
      } else if (event.key === "+" || event.key === "=") {
        setZoomed(true);
      } else if (event.key === "-") {
        setZoomed(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [effectiveMedia.length, hasMultiple, viewerOpen]);

  useEffect(() => {
    const img = mainImgRef.current;
    if (!activeItem || !img || !(img.complete && img.naturalWidth > 0)) return;
    const itemId = activeItem.id;
    const frame = requestAnimationFrame(() => {
      setLoadedIds((prev) => {
        if (prev.has(itemId)) return prev;
        const next = new Set(prev);
        next.add(itemId);
        return next;
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [activeItem]);

  const markLoaded = (id: string) => {
    setLoadedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const markFailed = (id: string) => {
    setFailedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const stepImage = (delta: number) => {
    if (!hasMultiple) return;
    setZoomed(false);
    setSelectedIndex(
      (current) => (current + delta + effectiveMedia.length) % effectiveMedia.length,
    );
  };

  const openViewer = () => {
    if (!activeSource) return;
    setZoomed(false);
    setViewerOpen(true);
  };

  const handleStageKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      stepImage(1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      stepImage(-1);
    }
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple || event.touches.length !== 1) return;
    touchStartRef.current = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
    };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || !hasMultiple || event.changedTouches.length !== 1) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      stepImage(dx < 0 ? 1 : -1);
    }
  };

  const handleThumbHover = (index: number) => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(hover: hover) and (pointer: fine)").matches
    ) {
      setSelectedIndex(index);
    }
  };

  return (
    <div
      className="flex min-w-0 flex-col gap-3 md:flex-row md:items-start"
      onKeyDown={handleStageKeyDown}
    >
      {/* Single responsive thumbnail rail: vertical left column on md+, horizontal row below on mobile */}
      {hasMultiple && (
        <div
          role="group"
          aria-label="Project gallery thumbnails"
          className="scrollbar-none order-2 flex flex-row gap-2 overflow-x-auto pb-0.5 md:order-1 md:h-[22.75rem] md:w-[5.125rem] md:shrink-0 md:flex-col md:justify-start md:gap-2.5 md:overflow-y-auto md:pb-0 lg:h-[22rem] xl:h-[22.5rem]"
        >
          {effectiveMedia.map((item, index) => {
            const thumb = !failedIds.has(item.id) ? resolvedMediaSrc(item, 240) : null;
            const isSelected = boundedIndex === index;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedIndex(index)}
                onMouseEnter={() => handleThumbHover(index)}
                aria-label={`View image ${index + 1}: ${item.caption || item.altText}`}
                aria-pressed={isSelected}
                className={cn(
                  "aspect-square w-16 shrink-0 overflow-hidden rounded-xl border bg-[#F5F6F1] p-1 transition-[border-color,box-shadow,opacity,transform] duration-180 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] md:w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-reduce:transition-none",
                  isSelected
                    ? "border-volt-action opacity-100 shadow-xs ring-2 ring-volt/20"
                    : "border-line opacity-80 hover:border-alloy/45 hover:opacity-100",
                )}
              >
                {thumb ? (
                  <img
                    src={thumb.src}
                    alt=""
                    width={120}
                    height={100}
                    loading="lazy"
                    decoding="async"
                    onError={() => markFailed(item.id)}
                    className="h-full w-full rounded-lg object-contain"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center rounded-lg bg-mineral text-muted">
                    <Cpu aria-hidden="true" className="h-4 w-4" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Prominent Main Stage sized to match natural hardware photo aspect & hero card balance */}
      <div className="order-1 min-w-0 flex-1 md:order-2">
        <div
          tabIndex={hasMultiple ? 0 : undefined}
          aria-label={hasMultiple ? `${title} image gallery, use arrow keys to switch` : undefined}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          data-testid="gallery-main-stage"
          className="gallery-stage-sheen surface-card-specular group relative aspect-[6/5] w-full overflow-hidden rounded-2xl border border-line bg-[#F5F6F1] md:aspect-auto md:h-[22.75rem] lg:h-[22rem] xl:h-[22.5rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action"
        >
          {activeSource && activeItem ? (
            <>
              {!isLoaded && (
                <div aria-hidden="true" className="loading-placeholder absolute inset-0" />
              )}
              <img
                ref={mainImgRef}
                key={activeItem.id}
                src={activeSource.src}
                srcSet={activeSource.srcSet}
                sizes={activeSource.sizes}
                alt={activeItem.altText}
                width={960}
                height={720}
                fetchPriority={boundedIndex === 0 ? "high" : "auto"}
                decoding={boundedIndex === 0 ? "sync" : "async"}
                onLoad={() => markLoaded(activeItem.id)}
                onError={() => markFailed(activeItem.id)}
                onClick={openViewer}
                className={cn(
                  "h-full w-full cursor-zoom-in object-contain transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.015] motion-reduce:transition-none motion-reduce:group-hover:scale-100",
                  isLoaded ? "opacity-100" : "opacity-0",
                )}
              />
            </>
          ) : (
            <div
              data-testid="gallery-fallback"
              className="flex h-full w-full flex-col items-center justify-center bg-alloy px-6 text-center text-white"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-volt">
                <Cpu aria-hidden="true" className="h-6 w-6" strokeWidth={1.75} />
              </div>
              <p className="font-display text-base font-semibold tracking-tight text-white sm:text-lg">
                {title}
              </p>
              {technologies.length > 0 && (
                <p className="mt-1.5 font-mono text-xs text-muted-on-alloy">
                  {technologies.slice(0, 4).join(" · ")}
                </p>
              )}
            </div>
          )}

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={() => stepImage(-1)}
                aria-label="Previous project image"
                className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line/90 bg-white/95 text-alloy shadow-card backdrop-blur-xs transition-[background-color,box-shadow,transform] duration-180 hover:bg-white hover:shadow-card-hover active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-reduce:transition-none sm:h-11 sm:w-11"
              >
                <ChevronLeft aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={() => stepImage(1)}
                aria-label="Next project image"
                className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-line/90 bg-white/95 text-alloy shadow-card backdrop-blur-xs transition-[background-color,box-shadow,transform] duration-180 hover:bg-white hover:shadow-card-hover active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-reduce:transition-none sm:h-11 sm:w-11"
              >
                <ChevronRight aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
              </button>

              <span
                aria-live="polite"
                className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/10 bg-alloy/85 px-2.5 py-1 font-mono text-[0.6875rem] font-medium text-white backdrop-blur-xs"
              >
                {boundedIndex + 1} / {effectiveMedia.length}
              </span>
            </>
          )}

          {activeSource && activeItem && (
            <button
              type="button"
              onClick={openViewer}
              aria-label={`Inspect ${activeItem.caption || title} fullscreen`}
              className="absolute right-3 bottom-3 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-alloy/90 text-white shadow-card backdrop-blur-xs transition-[background-color,transform] duration-180 hover:bg-alloy active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt-action motion-reduce:transition-none sm:h-11 sm:w-11"
            >
              <Maximize2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-label={`Fullscreen gallery: ${title}`}
        onClose={() => {
          setZoomed(false);
          setViewerOpen(false);
        }}
        onClick={(event) => event.target === dialogRef.current && setViewerOpen(false)}
        className="m-auto max-h-[92vh] w-[min(94vw,64rem)] rounded-xl border border-line/20 bg-alloy-deep p-0 text-white shadow-panel backdrop:bg-alloy-deep/85"
      >
        {activeSource && activeItem && (
          <div className="relative flex flex-col">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-semibold text-white">
                  {activeItem.caption || title}
                </p>
                {hasMultiple && (
                  <p className="font-mono text-[0.6875rem] text-muted-on-alloy">
                    Image {boundedIndex + 1} of {effectiveMedia.length}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomed((current) => !current)}
                  aria-label={zoomed ? "Reset image zoom" : "Zoom in on project image"}
                  aria-pressed={zoomed}
                  className="inline-flex h-10 items-center gap-1.5 rounded-md bg-white/10 px-3 font-sans text-xs font-medium text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt"
                >
                  {zoomed ? (
                    <>
                      <ZoomOut aria-hidden="true" className="h-4 w-4" />
                      1.75x
                    </>
                  ) : (
                    <>
                      <ZoomIn aria-hidden="true" className="h-4 w-4" />
                      Zoom
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setViewerOpen(false)}
                  aria-label="Close image preview"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative flex max-h-[70vh] items-center justify-center overflow-auto bg-alloy-deep p-2 sm:p-4">
              <img
                src={activeSource.src}
                alt={activeItem.altText}
                onClick={() => setZoomed((current) => !current)}
                className={cn(
                  "max-h-[65vh] w-auto rounded-lg object-contain transition-transform duration-200 ease-out motion-reduce:transition-none",
                  zoomed ? "scale-[1.75] cursor-zoom-out" : "scale-100 cursor-zoom-in",
                )}
              />

              {hasMultiple && (
                <>
                  <button
                    type="button"
                    onClick={() => stepImage(-1)}
                    aria-label="Previous fullscreen image"
                    className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-alloy shadow-card hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt"
                  >
                    <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepImage(1)}
                    aria-label="Next fullscreen image"
                    className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-alloy shadow-card hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-volt"
                  >
                    <ChevronRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {hasMultiple && (
              <div className="flex items-center justify-center gap-2 border-t border-white/10 bg-alloy px-4 py-2.5">
                {effectiveMedia.map((item, idx) => {
                  const thumb = !failedIds.has(item.id) ? resolvedMediaSrc(item, 180) : null;
                  const active = boundedIndex === idx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setZoomed(false);
                        setSelectedIndex(idx);
                      }}
                      aria-label={`Select image ${idx + 1}`}
                      aria-pressed={active}
                      className={cn(
                        "aspect-[4/3] w-14 overflow-hidden rounded border-2 bg-white p-0.5 transition-opacity",
                        active
                          ? "border-volt opacity-100"
                          : "border-white/20 opacity-65 hover:opacity-100",
                      )}
                    >
                      {thumb && (
                        <img src={thumb.src} alt="" className="h-full w-full object-contain" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
