import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAdminGate } from "@/app/lib/admin";
import { getAdminEventById } from "@/app/lib/db-events";
import EventForm, {
  type EventFormInitial,
} from "@/components/dashboard/event-form";
import DeleteEventButton from "@/components/events/DeleteEventButton";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit Event",
};

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Same admin gate as the rest of /dashboard; the layout also enforces it.
  const gate = await getAdminGate();
  if (gate.status !== "admin") {
    return null;
  }

  const found = await getAdminEventById(id);
  if (!found) {
    notFound();
  }

  const { event, tiers } = found;

  const initial: EventFormInitial = {
    id: event.id,
    name: event.name,
    slug: event.slug,
    sport: event.sport,
    description: event.description,
    date: event.date,
    startTime: event.startTime,
    endTime: event.endTime,
    locationName: event.locationName,
    mapUrl: event.mapUrl,
    driveUrl: event.driveUrl,
    capacity: event.capacity,
    status: event.status,
    photos: event.photos,
    ticketReleaseMode: event.ticketReleaseMode,
    tiers: tiers.map((tier) => ({
      id: tier.id,
      name: tier.name,
      description: tier.description,
      capacity: tier.capacity,
      price: tier.price,
      isVisible: tier.isVisible,
      maxPerOrder: tier.maxPerOrder,
    })),
  };

  return (
    <div className="-mx-4 -my-6 flex-1 bg-black px-4 py-8 text-white sm:-mx-6 sm:-my-8 sm:px-8 sm:py-10">
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <header className="space-y-4">
          <Link
            href={`/events/${event.slug}`}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/50 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to event page
          </Link>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-3">
              <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#bef264]">
                <span
                  className="inline-block size-1.5 rounded-full bg-[#bef264]"
                  aria-hidden="true"
                />
                Admin · Event CMS
              </p>
              <h1 className="text-3xl font-black uppercase leading-[0.95] tracking-[-0.03em] text-white sm:text-4xl md:text-5xl">
                Edit event
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-white/60 sm:text-[15px]">
                Update the details, photos or ticket tiers for{" "}
                <span className="font-semibold text-white">{event.name}</span>.
                Saving writes straight to{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[12px] text-[#bef264]">
                  public.events
                </code>{" "}
                and{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[12px] text-[#bef264]">
                  public.ticket_tiers
                </code>
                .
              </p>
            </div>

            <div className="w-full shrink-0 sm:w-auto sm:max-w-[380px]">
              <DeleteEventButton
                eventId={event.id}
                eventName={event.name}
                photoUrls={event.photos}
                redirectTo="/events"
              />
            </div>
          </div>
        </header>

        <EventForm initial={initial} />
      </div>
    </div>
  );
}
