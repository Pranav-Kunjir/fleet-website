"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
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
  /** Load the hero image eagerly (above-the-fold event pages). */
  priority?: boolean;
}

/**
 * Event photo gallery with an in-page shadcn Dialog lightbox.
 * Clicking the hero or any thumbnail opens a full-screen overlay on the same
 * page (arrows, keyboard ←/→, swipe, thumbnail strip, Esc/backdrop to close).
 */
export default function EventGallery({
  photos,
  eventName,
  frameColor = "#FF4438",
  past = false,
  priority = false,
}: EventGalleryProps) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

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

  const [heroPhoto, ...galleryPhotos] = photos;

  const openAt = (target: number) => {
    setIndex(target);
    setOpen(true);
  };

  const step = (delta: number) => {
    if (photos.length < 2) return;
    setIndex((current) => (current + delta + photos.length) % photos.length);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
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

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartX.current;
    touchStartX.current = null;
    if (startX === null || photos.length < 2) return;
    const endX = event.changedTouches[0]?.clientX ?? startX;
    const delta = endX - startX;
    if (Math.abs(delta) < 45) return;
    step(delta < 0 ? 1 : -1);
  };

  return (
    <>
      {/* Hero cover photo */}
      <div
        className="relative mb-2.5 p-2.5 shadow-[0_22px_60px_rgba(0,0,0,0.45)] sm:mb-3.5 sm:p-3.5"
        style={{ backgroundColor: frameColor }}
      >
        {past && (
          <span className="absolute right-4 top-4 z-10 border border-white/25 bg-[#0d0a12]/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/90">
            Past
          </span>
        )}

        <button
          type="button"
          onClick={() => openAt(0)}
          aria-label={`Open photo 1 of ${photos.length} in preview`}
          className="group relative block aspect-[16/9] w-full cursor-zoom-in overflow-hidden bg-[#1a1a1a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={heroPhoto}
            alt={`${eventName} event photo`}
            width={1400}
            height={788}
            {...(priority ? { fetchPriority: "high" as const } : {})}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
          <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1.5 bg-black/75 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/90 transition-colors group-hover:bg-[#FF4438]">
            <Maximize2 className="size-3" aria-hidden="true" />
            Preview
          </span>
        </button>
      </div>

      {/* Remaining photos as clickable thumbnails */}
      {galleryPhotos.length > 0 && (
        <ul
          aria-label={`${eventName} photo gallery`}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5"
        >
          {galleryPhotos.map((photoUrl, photoIndex) => {
            const absoluteIndex = photoIndex + 1;
            return (
              <li key={`${photoUrl}-${absoluteIndex}`}>
                <button
                  type="button"
                  onClick={() => openAt(absoluteIndex)}
                  aria-label={`Open photo ${absoluteIndex + 1} of ${photos.length} in preview`}
                  className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden border border-white/10 bg-[#1a1a1a] transition-colors hover:border-[#FF4438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoUrl}
                    alt={`${eventName} photo ${absoluteIndex + 1}`}
                    width={420}
                    height={315}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <span className="pointer-events-none absolute bottom-1.5 right-1.5 inline-flex size-6 items-center justify-center bg-black/70 text-white transition-colors group-hover:bg-[#FF4438]">
                    <Maximize2 className="size-3" aria-hidden="true" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Full-screen lightbox on the same page */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogPortal>
          <DialogOverlay className="z-50 bg-black/90 backdrop-blur-sm" />
          <DialogPrimitive.Content
            aria-modal="true"
            className="fixed inset-0 z-50 flex flex-col p-3 outline-none sm:p-5"
            onClick={handleBackdropClick}
            onKeyDown={handleKeyDown}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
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
                {eventName} · {index + 1} / {photos.length}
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
                key={photos[index]}
                src={photos[index]}
                alt={`${eventName} photo ${index + 1} of ${photos.length}`}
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
                    onClick={() => setIndex(photoIndex)}
                    aria-label={`Show photo ${photoIndex + 1} of ${photos.length}`}
                    aria-current={photoIndex === index ? "true" : undefined}
                    className={cn(
                      "relative h-12 w-16 shrink-0 overflow-hidden border-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:h-14 sm:w-20",
                      photoIndex === index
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
