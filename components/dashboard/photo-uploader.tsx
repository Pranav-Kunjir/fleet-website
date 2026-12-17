"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  MAX_EVENT_PHOTOS,
  formatBytes,
} from "@/components/dashboard/image-utils";

export interface PhotoItem {
  id: string;
  /** Present only for files picked in this session; absent for already-uploaded photos. */
  file?: File;
  /** Object URL for local files, or the public storage URL for saved photos. */
  previewUrl: string;
}

function photoLabel(photo: PhotoItem): string {
  return photo.file ? photo.file.name : "Saved photo";
}

interface PhotoUploaderProps {
  photos: PhotoItem[];
  onChange: (next: PhotoItem[]) => void;
  disabled?: boolean;
}

export function PhotoUploader({
  photos,
  onChange,
  disabled = false,
}: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Keep the latest list in a ref so the unmount cleanup can revoke every URL.
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(
    () => () => {
      photosRef.current.forEach((photo) => {
        if (photo.file) URL.revokeObjectURL(photo.previewUrl);
      });
    },
    [],
  );

  const openPicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const addFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const images = incoming.filter((file) => file.type.startsWith("image/"));
    const skipped = incoming.length - images.length;
    if (skipped > 0) {
      toast.error(
        `${skipped} file${skipped > 1 ? "s were" : " was"} skipped — only image files can be uploaded.`,
      );
    }
    if (images.length === 0) return;

    const remaining = MAX_EVENT_PHOTOS - photos.length;
    if (remaining <= 0) {
      toast.error(`You can upload up to ${MAX_EVENT_PHOTOS} photos.`);
      return;
    }

    const accepted = images.slice(0, remaining);
    if (images.length > remaining) {
      toast.error(
        `Only ${remaining} more photo${remaining > 1 ? "s" : ""} can be added (max ${MAX_EVENT_PHOTOS}).`,
      );
    }

    const items: PhotoItem[] = accepted.map((file) => ({
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    onChange([...photos, ...items]);
    if (inputRef.current) inputRef.current.value = "";
  };

  const removePhoto = (id: string) => {
    const target = photos.find((photo) => photo.id === id);
    if (target?.file) URL.revokeObjectURL(target.previewUrl);
    onChange(photos.filter((photo) => photo.id !== id));
  };

  const movePhoto = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setIsDragging(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    if (event.dataTransfer?.files?.length) addFiles(event.dataTransfer.files);
  };

  const isFull = photos.length >= MAX_EVENT_PHOTOS;

  return (
    <div
      className="space-y-4"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-white/50">
          The first photo becomes the cover. Use the arrows to reorder.
        </p>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums",
            isFull ? "bg-[#bef264] text-black" : "bg-white/10 text-white/70",
          )}
        >
          {photos.length} / {MAX_EVENT_PHOTOS} photos
        </span>
      </div>

      <input
        ref={inputRef}
        id="event_photos"
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          if (event.target.files) addFiles(event.target.files);
        }}
      />

      {photos.length === 0 ? (
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-6 py-10 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bef264]/60",
            isDragging
              ? "border-[#bef264] bg-[#bef264]/10"
              : "border-white/15 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.04]",
            disabled && "cursor-not-allowed opacity-60",
          )}
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-[#bef264]/15 text-[#bef264]">
            <UploadCloud className="size-5" aria-hidden="true" />
          </span>
          <span className="text-sm font-medium text-white">
            Drag &amp; drop photos here, or click to browse
          </span>
          <span className="text-xs text-white/45">
            Up to {MAX_EVENT_PHOTOS} images · converted to WebP (max 1600px wide)
            before upload
          </span>
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo, index) => (
            <div
              key={photo.id}
              className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                {/* Object URL preview — next/image cannot optimise blob: URLs. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.previewUrl}
                  alt={
                    photo.file
                      ? `Preview of ${photo.file.name}`
                      : "Saved event photo"
                  }
                  className="h-full w-full object-cover"
                />
                {index === 0 && (
                  <span className="absolute left-2 top-2 rounded bg-[#bef264] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-black">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  aria-label={`Remove ${photoLabel(photo)}`}
                  disabled={disabled}
                  onClick={() => removePhoto(photo.id)}
                  className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-full bg-black/75 text-white transition hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bef264] disabled:pointer-events-none disabled:opacity-40"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 px-2 py-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-medium text-white/80">
                    {photoLabel(photo)}
                  </p>
                  <p className="text-[10px] text-white/40">
                    {photo.file ? formatBytes(photo.file.size) : "Uploaded"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${photoLabel(photo)} earlier`}
                    disabled={disabled || index === 0}
                    onClick={() => movePhoto(index, -1)}
                    className="inline-flex size-6 items-center justify-center rounded-md bg-white/10 text-white transition hover:bg-[#bef264] hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bef264] disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${photoLabel(photo)} later`}
                    disabled={disabled || index === photos.length - 1}
                    onClick={() => movePhoto(index, 1)}
                    className="inline-flex size-6 items-center justify-center rounded-md bg-white/10 text-white transition hover:bg-[#bef264] hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bef264] disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {!isFull && (
            <button
              type="button"
              onClick={openPicker}
              disabled={disabled}
              className={cn(
                "flex min-h-[150px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-3 text-center text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bef264]/60",
                isDragging
                  ? "border-[#bef264] bg-[#bef264]/10 text-white"
                  : "border-white/15 bg-white/[0.02] text-white/50 hover:border-white/30 hover:bg-white/[0.04] hover:text-white",
                disabled && "cursor-not-allowed opacity-60",
              )}
            >
              <ImagePlus className="size-5" aria-hidden="true" />
              <span className="font-medium">
                Add more ({MAX_EVENT_PHOTOS - photos.length} left)
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
