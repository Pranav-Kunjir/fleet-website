"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil } from "lucide-react";
import DeleteEventButton from "@/components/events/DeleteEventButton";

interface AdminEventActionsProps {
  eventId: string;
  eventName: string;
  photoUrls: string[];
}

/**
 * Admin-only Edit/Delete bar on the public event page.
 *
 * The page itself is statically cached and cannot read session cookies, so this
 * small client island asks /api/admin/me after mount and renders the bar only
 * for members of public.admins. Regular visitors never see it.
 */
export default function AdminEventActions({
  eventId,
  eventName,
  photoUrls,
}: AdminEventActionsProps) {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // No Supabase session cookie in the browser -> definitely not an admin.
    // Skip the probe request entirely for signed-out visitors.
    const hasAuthCookie = document.cookie
      .split("; ")
      .some(
        (cookie) =>
          cookie.startsWith("sb-") && cookie.includes("-auth-token"),
      );
    if (!hasAuthCookie) return;

    let active = true;
    fetch("/api/admin/me", { cache: "no-store", credentials: "same-origin" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { isAdmin?: boolean } | null) => {
        if (active && data?.isAdmin) setIsAdmin(true);
      })
      .catch(() => {
        // Not signed in / offline — just don't show admin controls.
      });
    return () => {
      active = false;
    };
  }, []);

  if (!isAdmin) return null;

  return (
    <div className="mb-6 flex flex-col gap-3 border border-[#FF4438]/35 bg-[#16131d] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FF4438]">
          Admin controls
        </p>
        <p className="text-[12.5px] leading-snug text-white/55">
          Visible only because this account is listed in{" "}
          <span className="font-mono text-white/75">public.admins</span>.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/dashboard/events/${eventId}/edit`}
          className="inline-flex h-[38px] items-center gap-2 bg-[#FF4438] px-4 text-[11px] font-extrabold uppercase tracking-[-0.01em] text-white transition-colors hover:bg-[#e63a2f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <Pencil className="size-3.5" aria-hidden="true" />
          Edit event
        </Link>
        <DeleteEventButton
          eventId={eventId}
          eventName={eventName}
          photoUrls={photoUrls}
          redirectTo="/events"
        />
      </div>
    </div>
  );
}
