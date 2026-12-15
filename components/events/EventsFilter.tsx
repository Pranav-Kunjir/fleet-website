"use client";

import { useState } from "react";
import Link from "next/link";

export interface EventCardData {
  slug: string;
  name: string;
  sport: string;
  description: string;
  dateDisplay: string;
  timeDisplay: string;
  locationName: string;
  thumbnailUrl: string | null;
  isPast: boolean;
  status: string;
}

type Filter = "all" | "upcoming" | "past";

function badgeFor(event: EventCardData): { label: string; className: string } {
  if (event.isPast) {
    return {
      label: event.status === "completed" ? "Completed" : "Past Event",
      className: "bg-white/15 text-white/80",
    };
  }
  if (event.status === "sold_out") {
    return { label: "Sold Out", className: "bg-[#F5F3EF] text-[#0d0a12]" };
  }
  return { label: "Upcoming", className: "bg-[#FF4438] text-white" };
}

function EventCard({ event }: { event: EventCardData }) {
  const badge = badgeFor(event);
  const href = `/events/${event.slug}`;

  return (
    <article className="group flex flex-col overflow-hidden border border-white/10 bg-[#16131d] transition-colors hover:border-[#FF4438]/60">
      <Link
        href={href}
        aria-label={`View ${event.name}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-[#1a1a1a]"
      >
        {event.thumbnailUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={event.thumbnailUrl}
            alt={`${event.name} event photo`}
            width={700}
            height={438}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[radial-gradient(circle_at_30%_20%,rgba(255,68,56,0.35),transparent_55%),linear-gradient(135deg,#1b1626,#0d0a12)] px-6 text-center">
            <span className="font-script text-[34px] leading-none text-[#F5F3EF]">
              Fleet Pune
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/50">
              Photos coming soon
            </span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="border border-white/15 bg-[#0d0a12]/90 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#F5F3EF]">
            {event.sport}
          </span>
          <span
            className={`px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider ${badge.className}`}
          >
            {badge.label}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6">
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[#FF4438]">
            {event.dateDisplay} · {event.locationName}
          </p>
          <h3 className="mb-2.5 font-sans text-[22px] font-black uppercase leading-[1.02] tracking-[-0.03em] text-[#F5F3EF] sm:text-[26px]">
            <Link
              href={href}
              className="transition-colors hover:text-[#FF4438]"
            >
              {event.name}
            </Link>
          </h3>
          <p className="line-clamp-3 text-[14px] leading-[1.6] text-white/75">
            {event.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-[12px] font-extrabold uppercase tracking-tight">
          <span className="truncate text-white/60">{event.timeDisplay}</span>
          <Link
            href={href}
            className="shrink-0 text-[#FF4438] transition-colors hover:text-white"
          >
            Event Details →
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function EventsFilter({ events }: { events: EventCardData[] }) {
  const [filter, setFilter] = useState<Filter>("all");

  const upcoming = events.filter((event) => !event.isPast);
  const past = events.filter((event) => event.isPast);
  const visible =
    filter === "all" ? events : filter === "upcoming" ? upcoming : past;

  const tabs: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "All Events", count: events.length },
    { value: "upcoming", label: "Upcoming", count: upcoming.length },
    { value: "past", label: "Past Events", count: past.length },
  ];

  const emptyMessage =
    filter === "upcoming"
      ? "No upcoming events right now. New runs, matches and meetups are announced here first — check back soon."
      : filter === "past"
        ? "No past events yet. Once a Fleet Pune event has taken place, it will be archived here."
        : "No events are published yet. New runs, matches and meetups are announced here first — check back soon.";

  return (
    <div className="space-y-8">
      {/* Filter bar */}
      <div className="flex flex-col gap-4 border-b border-white/15 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div
            role="group"
            aria-label="Filter events by date"
            className="flex flex-wrap items-center gap-2"
          >
            {tabs.map((tab) => {
              const isActive = filter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setFilter(tab.value)}
                  className={`inline-flex items-center gap-2 border px-4 py-2.5 text-[11px] font-extrabold uppercase tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4438]/70 ${
                    isActive
                      ? "border-[#FF4438] bg-[#FF4438] text-white"
                      : "border-white/15 bg-[#16131d] text-white/70 hover:border-white/35 hover:text-white"
                  }`}
                >
                  {tab.label}
                  <span
                    className={`min-w-[20px] px-1.5 py-0.5 text-center text-[10px] font-extrabold tabular-nums ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-white/10 text-white/70"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-[12px] uppercase tracking-wider text-white/45">
            Newest first · {events.length} event{events.length === 1 ? "" : "s"}{" "}
            · {upcoming.length} upcoming · {past.length} past
          </p>
        </div>
      </div>

      {/* Results */}
      {events.length === 0 ? (
        <div className="border border-dashed border-white/15 bg-[#16131d]/60 px-6 py-16 text-center">
          <p className="mb-2 font-serif text-[24px] text-[#FF4438]">
            Nothing on the calendar yet
          </p>
          <p className="mx-auto max-w-[460px] text-[15px] leading-[1.65] text-white/70">
            {emptyMessage}
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="border border-dashed border-white/15 bg-[#16131d]/60 px-6 py-14 text-center">
          <p className="mx-auto mb-5 max-w-[460px] text-[15px] leading-[1.65] text-white/70">
            {emptyMessage}
          </p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="inline-flex items-center border border-[#FF4438] bg-[#FF4438] px-5 py-2.5 text-[11px] font-extrabold uppercase tracking-[-0.01em] text-white transition-colors hover:bg-[#e63a2f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            Show all events
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 sm:gap-8">
          {visible.map((event) => (
            <EventCard key={event.slug} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
