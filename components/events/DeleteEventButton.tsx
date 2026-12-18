"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import {
  EVENT_PHOTO_BUCKET,
  eventPhotoPathFromPublicUrl,
} from "@/app/lib/event-photos";
import { cn } from "@/lib/utils";

interface DeleteEventButtonProps {
  eventId: string;
  eventName?: string;
  /** Public URLs from events.event_photos; storage files are removed after the row. */
  photoUrls?: string[];
  /** Where to go once deleted. Defaults to the public /events list. */
  redirectTo?: string;
  className?: string;
}

/**
 * Admin-only delete control with an inline two-step confirmation. Deletes the
 * event row (ticket tiers cascade in Postgres), removes its photos from the
 * event_page_photos bucket, then navigates away.
 */
export default function DeleteEventButton({
  eventId,
  eventName,
  photoUrls = [],
  redirectTo = "/events",
  className,
}: DeleteEventButtonProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setError(null);

    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("events")
      .delete()
      .eq("id", eventId);

    if (deleteError) {
      setDeleting(false);
      setError(
        deleteError.message.toLowerCase().includes("row-level security")
          ? "Your account is not allowed to delete events (blocked by RLS). Make sure the admin delete policy has been applied."
          : `Could not delete the event: ${deleteError.message}`,
      );
      return;
    }

    // Best-effort photo cleanup; the event row is already gone.
    const paths = photoUrls
      .map(eventPhotoPathFromPublicUrl)
      .filter((path): path is string => Boolean(path));
    if (paths.length > 0) {
      await supabase.storage.from(EVENT_PHOTO_BUCKET).remove(paths);
    }

    // The event row is gone — drop the cached public event pages/list so it
    // disappears immediately (admin session authorises the revalidate route).
    try {
      await fetch("/api/revalidate-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
    } catch {
      // Best effort; the cache also refreshes within its short lifetime.
    }

    router.push(redirectTo);
    router.refresh();
  };

  if (!confirming) {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="inline-flex h-[38px] items-center gap-2 border border-[#FF4438]/50 bg-transparent px-4 text-[11px] font-extrabold uppercase tracking-[-0.01em] text-[#FF4438] transition-colors hover:border-[#FF4438] hover:bg-[#FF4438] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4438]/70"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
          Delete event
        </button>
      </div>
    );
  }

  return (
    <div
      role="alertdialog"
      aria-label={`Confirm deleting ${eventName ?? "this event"}`}
      className={cn(
        "flex w-full flex-wrap items-center gap-2 rounded-lg border border-[#FF4438]/40 bg-[#1c1014] px-3 py-2.5",
        className,
      )}
    >
      <p className="w-full text-[12px] leading-snug text-white/80 sm:w-auto sm:flex-1">
        Delete{" "}
        <span className="font-semibold text-white">
          {eventName ?? "this event"}
        </span>
        ? This permanently removes its ticket tiers and photos.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex h-[34px] items-center gap-1.5 bg-[#FF4438] px-3 text-[11px] font-extrabold uppercase tracking-[-0.01em] text-white transition-colors hover:bg-[#e63a2f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-60"
        >
          {deleting ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 className="size-3.5" aria-hidden="true" />
          )}
          {deleting ? "Deleting…" : "Confirm delete"}
        </button>
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            setError(null);
          }}
          disabled={deleting}
          className="inline-flex h-[34px] items-center border border-white/20 px-3 text-[11px] font-extrabold uppercase tracking-[-0.01em] text-white/75 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
      {error && (
        <p role="alert" className="w-full text-[12px] leading-snug text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
