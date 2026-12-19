"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  X,
} from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface EventGalleryProps {
  /** Public photo URLs in display order; first one is the cover. */
  photos: string[];
  eventName: string;
  /** Colour of the frame behind the hero image. */
  frameColor?: string;
  /** Shows the small PAST banner in the top-right corner of the hero frame. */
  past?: boolean;
  /** Load the first photo eagerly (above-the-fold event pages). */
  priority?: boolean;
  /**
   * Use a portrait 4:5 frame (matching portrait CMS event photos) instead of
   * the landscape 16:9 frame used for static/demo event photos.
   */
  portrait?: boolean;
}

const AUTOPLAY_MS = 5000;
const SWIPE_THRESHOLD_PX = 40;
const CLICK_AFTER_SWIPE_MS = 350;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onStoreChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onStoreChange);
  return () => query.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
}

/**
 * Event photo gallery:
 *  - Auto-advancing, swipeable carousel on the page (pauses on hover, touch,
 *    keyboard focus, in the lightbox, or via the play/pause button; respects
 *    prefers-reduced-motion).
 *  - Tapping any slide opens the in-page shadcn Dialog lightbox with arrows,
 *    keyboard ←/→, swipe, a thumbnail strip, Esc and backdrop close.
 */
export default function EventGallery({
  photos,
  eventName,
  frameColor = "#FF4438",
  past = false,
  priority = false,
  portrait = false,
}: EventGalleryProps) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const lightboxTouchStartX = useRef<number | null>(null);
  const carouselTouchStartX = useRef<number | null>(null);
  const lastSwipeAt = useRef(0);

  // Warm the remaining photos after the initial paint so autoplay/swipes
  // don't reveal blank slides, without competing with the hero image LCP.
  useEffect(() => {
    if (photos.length < 2 || reducedMotion) return;

    const preload = () => {
      for (const photoUrl of photos.slice(1)) {
        const image = new Image();
        image.decoding = "async";
        image.src = photoUrl;
      }
    };

    let idleId: number | undefined;
    let timeoutId: number | undefined;

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(preload, { timeout: 3000 });
    } else {
      timeoutId = window.setTimeout(preload, 2000);
    }

    return () => {
      if (
        idleId !== undefined &&
        typeof window.cancelIdleCallback === "function"
      ) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [photos, reducedMotion]);

  const activeIndex = photos.length > 0 ? index % photos.length : 0;

  // Auto-advance the carousel unless paused (hover, focus, touch, lightbox,
  // manual pause) or the visitor prefers reduced motion.
  useEffect(() => {
    if (
      photos.length < 2 ||
      !playing ||
      open ||
      hovered ||
      focused ||
      touching ||
      reducedMotion
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % photos.length);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(timer);
  }, [
    photos.length,
    playing,
    open,
    hovered,
    focused,
    touching,
    reducedMotion,
  ]);

  if (photos.length === 0) {
    return (
      <div className="flex aspect-[16/7] w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_30%_20%,rgba(255,68,56,0.35),transparent_55%),linear-gradient(135deg,#1b1626,#0d0a12)] px-6 text-center">
        <span className="font-script text-[44px] leading-none text-[#F5F3EF]">
          Fleet Pune
        </span>
        <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/50">
          Event photos coming soon
        </span>
      </div>
    );
  }

  const goTo = (target: number) => {
    if (photos.length === 0) return;
    const next = ((target % photos.length) + photos.length) % photos.length;
    setIndex(next);
  };

  const step = (delta: number) => {
    if (photos.length < 2) return;
    setIndex((current) => {
      const base = ((current % photos.length) + photos.length) % photos.length;
      return (base + delta + photos.length) % photos.length;
    });
  };

  const openAt = (target: number) => {
    setIndex(target);
    setOpen(true);
  };

  const handleLightboxKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    }
  };

  const handleBackdropClick = (event: React.MouseEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) setOpen(false);
  };

  const handleLightboxTouchStart = (
    event: React.TouchEvent<HTMLDivElement>,
  ) => {
    lightboxTouchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleLightboxTouchEnd = (
    event: React.TouchEvent<HTMLDivElement>,
  ) => {
    const startX = lightboxTouchStartX.current;
    lightboxTouchStartX.current = null;
    if (startX === null || photos.length < 2) return;
    const endX = event.changedTouches[0]?.clientX ?? startX;
    const delta = endX - startX;
    if (Math.abs(delta) < 45) return;
    step(delta < 0 ? 1 : -1);
  };

  const handleCarouselTouchStart = (
    event: React.TouchEvent<HTMLDivElement>,
  ) => {
    carouselTouchStartX.current = event.touches[0]?.clientX ?? null;
    setTouching(true);
  };

  const handleCarouselTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const startX = carouselTouchStartX.current;
    carouselTouchStartX.current = null;
    setTouching(false);
    if (startX === null || photos.length < 2) return;
    const endX = event.changedTouches[0]?.clientX ?? startX;
    const delta = endX - startX;
    if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
    lastSwipeAt.current = Date.now();
    step(delta < 0 ? 1 : -1);
  };

  const handleCarouselTouchCancel = () => {
    carouselTouchStartX.current = null;
    setTouching(false);
  };

  const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") setHovered(true);
  };

  const handlePointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") setHovered(false);
  };

  const handleFocusCapture = (event: React.FocusEvent<HTMLDivElement>) => {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      typeof target.matches === "function" &&
      target.matches(":focus-visible")
    ) {
      setFocused(true);
    }
  };

  const handleBlurCapture = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setFocused(false);
    }
  };

  return (
    <>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={`${eventName} photos`}
        className={portrait ? "mx-auto w-full max-w-[420px]" : undefined}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onFocusCapture={handleFocusCapture}
        onBlurCapture={handleBlurCapture}
      >
        {/* Coloured photo frame */}
        <div
          className="p-2.5 shadow-[0_22px_60px_rgba(0,0,0,0.45)] sm:p-3.5"
          style={{ backgroundColor: frameColor }}
        >
          <div className="relative overflow-hidden bg-[#1a1a1a]">
            {/* Sliding track */}
            <div
              className="flex motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out"
              style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
              onTouchStart={handleCarouselTouchStart}
              onTouchEnd={handleCarouselTouchEnd}
              onTouchCancel={handleCarouselTouchCancel}
            >
              {photos.map((photoUrl, photoIndex) => {
                const isActive = photoIndex === activeIndex;
                const isFirst = photoIndex === 0;
                return (
                  <div
                    key={`${photoUrl}-${photoIndex}`}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`Photo ${photoIndex + 1} of ${photos.length}`}
                    aria-hidden={!isActive}
                    className={cn(
                      "relative w-full shrink-0",
                      portrait ? "aspect-[4/5]" : "aspect-[16/9]",
                    )}
                  >
                    <button
                      type="button"
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => {
                        if (Date.now() - lastSwipeAt.current < CLICK_AFTER_SWIPE_MS) {
                          return;
                        }
                        openAt(photoIndex);
                      }}
                      aria-label={`Open photo ${photoIndex + 1} of ${photos.length} in preview`}
                      className="group relative block h-full w-full cursor-zoom-in overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-inset"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoUrl}
                        alt={`${eventName} photo ${photoIndex + 1}`}
                        width={portrait ? 1080 : 1400}
                        height={portrait ? 1350 : 788}
                        loading={isFirst ? "eager" : "lazy"}
                        {...(priority && isFirst
                          ? { fetchPriority: "high" as const }
                          : {})}
                        decoding="async"
                        draggable={false}
                        className="h-full w-full select-none object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out group-hover:scale-[1.02]"
                      />
                      <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1.5 bg-black/75 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/90 transition-colors group-hover:bg-[#FF4438]">
                        <Maximize2 className="size-3" aria-hidden="true" />
                        Preview
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Counter (multiple photos only) */}
            {photos.length > 1 && (
              <span className="pointer-events-none absolute left-2 top-2 z-10 bg-black/65 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/90 sm:left-3 sm:top-3">
                {activeIndex + 1} / {photos.length}
              </span>
            )}

            {/* PAST banner */}
            {past && (
              <span className="pointer-events-none absolute right-2 top-2 z-10 border border-white/25 bg-[#0d0a12]/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/90 sm:right-3 sm:top-3">
                Past
              </span>
            )}

            {/* Previous / next arrows */}
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous photo"
                  className="absolute left-2 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center border border-white/15 bg-black/55 text-white backdrop-blur-sm transition-colors hover:border-[#FF4438] hover:bg-[#FF4438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:left-3 sm:size-11"
                >
                  <ChevronLeft className="size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next photo"
                  className="absolute right-2 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center border border-white/15 bg-black/55 text-white backdrop-blur-sm transition-colors hover:border-[#FF4438] hover:bg-[#FF4438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:right-3 sm:size-11"
                >
                  <ChevronRight className="size-5" aria-hidden="true" />
                </button>
              </>
            )}

            {/* Pause / play toggle for the auto-advancing slideshow */}
            {photos.length > 1 && (
              <button
                type="button"
                onClick={() => setPlaying((current) => !current)}
                aria-label={
                  playing ? "Pause photo slideshow" : "Play photo slideshow"
                }
                aria-pressed={!playing}
                className="absolute bottom-2 left-2 z-10 inline-flex size-9 items-center justify-center border border-white/15 bg-black/60 text-white transition-colors hover:border-[#FF4438] hover:bg-[#FF4438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 motion-reduce:hidden sm:bottom-3 sm:left-3 sm:size-10"
              >
                {playing ? (
                  <Pause className="size-4" aria-hidden="true" />
                ) : (
                  <Play className="size-4" aria-hidden="true" />
                )}
              </button>
            )}
          </div>

          {/* Dot pagination (multiple photos only) */}
          {photos.length > 1 && (
            <div className="mt-1 flex items-center justify-center sm:mt-2">
              {photos.map((photoUrl, photoIndex) => {
                const isActive = photoIndex === activeIndex;
                return (
                  <button
                    key={`${photoUrl}-dot-${photoIndex}`}
                    type="button"
                    onClick={() => goTo(photoIndex)}
                    aria-label={`Go to photo ${photoIndex + 1} of ${photos.length}`}
                    aria-current={isActive ? "true" : undefined}
                    className="group inline-flex h-8 w-8 items-center justify-center focus-visible:outline-none sm:h-7 sm:w-7"
                  >
                    <span
                      className={cn(
                        "block h-1.5 rounded-full transition-all duration-300",
                        isActive
                          ? "w-5 bg-[#0d0a12]"
                          : "w-1.5 bg-[#0d0a12]/35 group-hover:bg-[#0d0a12]/60 group-focus-visible:ring-2 group-focus-visible:ring-[#0d0a12]",
                      )}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full-screen lightbox on the same page */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogPortal>
          <DialogOverlay className="z-50 bg-black/90 backdrop-blur-sm" />
          <DialogPrimitive.Content
            aria-modal="true"
            className="fixed inset-0 z-50 flex flex-col p-3 outline-none sm:p-5"
            onClick={handleBackdropClick}
            onKeyDown={handleLightboxKeyDown}
            onTouchStart={handleLightboxTouchStart}
            onTouchEnd={handleLightboxTouchEnd}
          >
            <DialogTitle className="sr-only">
              {eventName} — photo preview
            </DialogTitle>
            <DialogDescription className="sr-only">
              Use the previous and next buttons, arrow keys or swipe to browse
              photos. Press Escape or click outside the photo to close.
            </DialogDescription>

            {/* Top bar: counter + close */}
            <div className="flex shrink-0 items-center justify-between gap-3">
              <span className="min-w-0 truncate text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/75">
                {eventName} · {activeIndex + 1} / {photos.length}
              </span>
              <DialogPrimitive.Close asChild>
                <button
                  type="button"
                  aria-label="Close photo preview"
                  className="inline-flex size-11 shrink-0 items-center justify-center border border-white/20 bg-black/60 text-white transition-colors hover:border-[#FF4438] hover:bg-[#FF4438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </DialogPrimitive.Close>
            </div>

            {/* Stage */}
            <div
              className="relative flex min-h-0 flex-1 items-center justify-center py-3"
              onClick={handleBackdropClick}
            >
              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    step(-1);
                  }}
                  aria-label="Previous photo"
                  className="absolute left-0 z-10 inline-flex size-11 items-center justify-center border border-white/20 bg-black/60 text-white transition-colors hover:border-[#FF4438] hover:bg-[#FF4438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:left-2"
                >
                  <ChevronLeft className="size-6" aria-hidden="true" />
                </button>
              )}

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={photos[activeIndex]}
                src={photos[activeIndex]}
                alt={`${eventName} photo ${activeIndex + 1} of ${photos.length}`}
                className="max-h-full max-w-full select-none object-contain shadow-[0_24px_80px_rgba(0,0,0,0.7)]"
                draggable={false}
              />

              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    step(1);
                  }}
                  aria-label="Next photo"
                  className="absolute right-0 z-10 inline-flex size-11 items-center justify-center border border-white/20 bg-black/60 text-white transition-colors hover:border-[#FF4438] hover:bg-[#FF4438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:right-2"
                >
                  <ChevronRight className="size-6" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Thumbnail strip */}
            {photos.length > 1 && (
              <div
                className="flex shrink-0 items-center justify-center gap-2 overflow-x-auto px-1 pb-1 pt-1"
                onClick={handleBackdropClick}
              >
                {photos.map((photoUrl, photoIndex) => (
                  <button
                    key={`${photoUrl}-thumb-${photoIndex}`}
                    type="button"
                    onClick={() => goTo(photoIndex)}
                    aria-label={`Show photo ${photoIndex + 1} of ${photos.length}`}
                    aria-current={
                      photoIndex === activeIndex ? "true" : undefined
                    }
                    className={cn(
                      "relative h-12 w-16 shrink-0 overflow-hidden border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:h-14 sm:w-20",
                      photoIndex === activeIndex
                        ? "border-[#FF4438] opacity-100"
                        : "border-transparent opacity-55 hover:opacity-100",
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </DialogPrimitive.Content>
        </DialogPortal>
      </Dialog>
    </>
  );
}
