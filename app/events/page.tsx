import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import Navbar, { BrandLogo } from "@/components/navbar/Navbar";
import Footer from "@/components/footer/Footer";
import { JsonLd } from "@/components/seo/JsonLd";
import EventsFilter, {
  type EventCardData,
} from "@/components/events/EventsFilter";
import { FLEET_SOCIAL_LINKS, SITE_NAME, SITE_URL } from "@/app/lib/site";
import { getBreadcrumbSchema } from "@/app/lib/structured-data";
import {
  currentTimeMs,
  formatEventDate,
  formatEventTimeRange,
  getPublicEvents,
  isEventPast,
  plainTextExcerpt,
} from "@/app/lib/db-events";

const EVENTS_PAGE_TITLE =
  "Sports Events, Running Club & Weekend Activities in Pune";
const EVENTS_PAGE_DESCRIPTION =
  "Explore upcoming running sessions, weekend 5v5 & 7v7 turf football, box cricket, badminton, pickleball and social sports events in Pune with Fleet Pune.";

export const metadata: Metadata = {
  title: EVENTS_PAGE_TITLE,
  description: EVENTS_PAGE_DESCRIPTION,
  keywords: [
    "Fleet Pune events",
    "Pune Fleet",
    "sports events in Pune",
    "running club in Pune",
    "weekend activities in Pune",
    "pickleball in Pune",
    "football groups in Pune",
    "badminton in Pune",
    "cycling groups in Pune",
    "sporting community in Pune",
  ],
  alternates: {
    canonical: "/events",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: `${SITE_URL}/events`,
    siteName: SITE_NAME,
    title: `${EVENTS_PAGE_TITLE} | ${SITE_NAME}`,
    description: EVENTS_PAGE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${EVENTS_PAGE_TITLE} | ${SITE_NAME}`,
    description: EVENTS_PAGE_DESCRIPTION,
  },
};

/**
 * Reads Supabase at request time (cookies + events query) and computes the
 * upcoming/past flags against today's date in Pune. Streams in behind Suspense.
 */
async function EventsListing() {
  // Everything below (DB read + "today" in Pune) must run per request, never
  // during prerender — io() suspends for the static shell and resolves instantly
  // on real requests.
  await io();

  const events = await getPublicEvents();
  // "Past" flips as soon as the event's end time (Asia/Kolkata) has passed.
  const nowMs = currentTimeMs();

  const cards: EventCardData[] = events.map((event) => ({
    slug: event.slug,
    name: event.name,
    sport: event.sport,
    description: plainTextExcerpt(event.description, 170),
    dateDisplay: formatEventDate(event.date),
    timeDisplay: formatEventTimeRange(event.startTime, event.endTime),
    locationName: event.locationName ?? "Pune",
    // Thumbnail = first photo in event_photos (jsonb array of public URLs).
    thumbnailUrl: event.photos[0] ?? null,
    isPast: isEventPast(event, nowMs),
    status: event.status,
  }));

  return <EventsFilter events={cards} />;
}

function EventsLoading() {
  return (
    <div aria-hidden="true" className="space-y-8">
      <div className="flex flex-wrap gap-2 border-b border-white/15 pb-6">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-[42px] w-[128px] animate-pulse border border-white/10 bg-[#16131d]"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 sm:gap-8">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="animate-pulse overflow-hidden border border-white/10 bg-[#16131d]"
          >
            <div className="aspect-[16/10] w-full bg-white/5" />
            <div className="space-y-3 p-6">
              <div className="h-3 w-1/3 bg-white/10" />
              <div className="h-6 w-3/4 bg-white/10" />
              <div className="h-3 w-full bg-white/5" />
              <div className="h-3 w-5/6 bg-white/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function EventsIndexPage() {
  const breadcrumbJsonLd = getBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Events", path: "/events" },
  ]);

  return (
    <div className="relative flex min-h-screen flex-col bg-[#0d0a12] text-[#F5F3EF]">
      <JsonLd data={breadcrumbJsonLd} />

      <Navbar
        brand={<BrandLogo />}
        items={[
          { label: "HOME", href: "/" },
          { label: "EVENTS", href: "/events" },
          {
            label: "AROUNDU",
            href: FLEET_SOCIAL_LINKS.aroundu,
            external: true,
          },
        ]}
        action={{
          label: "JOIN WHATSAPP",
          href: FLEET_SOCIAL_LINKS.whatsapp,
          showIndicator: true,
          external: true,
        }}
      />

      <main className="relative z-10 mx-auto w-full max-w-[1280px] flex-1 px-4 pb-16 pt-28 sm:px-8 sm:pb-24 sm:pt-36">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 text-[12px] font-bold uppercase tracking-wider text-white/60"
        >
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="transition-colors hover:text-white">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-[#FF4438]">
              Events
            </li>
          </ol>
        </nav>

        {/* Page Header with Single Clear H1 */}
        <header className="mb-12 max-w-[820px] sm:mb-16">
          <p className="mb-2 font-serif text-[22px] leading-tight text-[#FF4438] sm:text-[28px]">
            Come alone or with a friend, leave with a crew
          </p>
          <h1 className="mb-4 font-sans text-[38px] font-black uppercase leading-[0.92] tracking-[-0.04em] text-[#F5F3EF] sm:text-[58px] md:text-[68px]">
            Fleet Pune Sports Events &amp; Weekend Sessions
          </h1>
          <p className="font-sans text-[15px] leading-[1.65] text-white/80 sm:text-[16.5px]">
            Every Fleet Pune run, match and meetup in one place — newest first.
            Filter by upcoming or past events and open any event for the full
            details and tickets.
          </p>
        </header>

        <section aria-label="All Fleet Pune events">
          <Suspense fallback={<EventsLoading />}>
            <EventsListing />
          </Suspense>
        </section>
      </main>

      <Footer />
    </div>
  );
}
