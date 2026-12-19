import { Ticket } from "lucide-react";
import Navbar, { BrandLogo } from "@/components/navbar/Navbar";
import Footer from "@/components/footer/Footer";
import SlideArrowButton from "@/components/ui/SlideArrowButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { MarkdownContent } from "@/components/markdown-content";
import AdminEventActions from "@/components/events/AdminEventActions";
import EventGallery from "@/components/events/EventGallery";
import TicketPurchaseSection from "@/components/events/TicketPurchaseSection";
import { FLEET_SOCIAL_LINKS, SITE_NAME, SITE_URL } from "@/app/lib/site";
import { getBreadcrumbSchema } from "@/app/lib/structured-data";
import {
  formatEventDate,
  formatEventTimeRange,
  markdownToPlainText,
  type DbEvent,
  type DbTicketTier,
} from "@/app/lib/db-events";

interface DbEventDetailProps {
  event: DbEvent;
  tiers: DbTicketTier[];
  /** True once the event's end time (Asia/Kolkata) has passed. */
  past: boolean;
}

/**
 * Public detail page for an event created through the admin CMS
 * (`public.events` + `public.ticket_tiers`).
 */
export default function DbEventDetail({
  event,
  tiers,
  past,
}: DbEventDetailProps) {
  const dateDisplay = formatEventDate(event.date);
  const timeDisplay = formatEventTimeRange(event.startTime, event.endTime);
  const location = event.locationName ?? "Pune";
  const isCompleted = event.status === "completed";
  const isSoldOut = event.status === "sold_out";
  const canPurchase = !past && event.status === "published";
  const purchasablePrices = tiers
    .filter((tier) => tier.spotsLeft > 0)
    .map((tier) => tier.price);
  const lowestPrice =
    purchasablePrices.length > 0 ? Math.min(...purchasablePrices) : 0;
  const ticketCtaLabel =
    lowestPrice > 0
      ? `Buy tickets · from ₹${lowestPrice.toLocaleString("en-IN")}`
      : "Buy tickets";

  let statusLabel = "Upcoming Event";
  let statusClass = "bg-[#FF4438] text-white";
  if (isCompleted) {
    statusLabel = "Past Event · Completed";
    statusClass = "bg-white/15 text-white/80";
  } else if (past) {
    statusLabel = "Past Event";
    statusClass = "bg-white/15 text-white/80";
  } else if (isSoldOut) {
    statusLabel = "Sold Out";
    statusClass = "bg-[#F5F3EF] text-[#0d0a12]";
  }

  const breadcrumbJsonLd = getBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Events", path: "/events" },
    { name: event.name, path: `/events/${event.slug}` },
  ]);

  const startsAt = event.date
    ? `${event.date}T${event.startTime ?? "00:00:00"}+05:30`
    : undefined;
  const endsAt =
    event.date && event.endTime ? `${event.date}T${event.endTime}+05:30` : undefined;
  const eventJsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.name,
    ...(startsAt ? { startDate: startsAt } : {}),
    ...(endsAt ? { endDate: endsAt } : {}),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: location,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Pune",
        addressRegion: "Maharashtra",
        addressCountry: "IN",
      },
    },
    ...(event.photos.length > 0 ? { image: event.photos } : {}),
    description: markdownToPlainText(event.description).slice(0, 400),
    organizer: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    url: `${SITE_URL}/events/${event.slug}`,
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-[#0d0a12] text-[#F5F3EF]">
      <JsonLd data={[breadcrumbJsonLd, eventJsonLd]} />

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

      <main className="relative z-10 mx-auto w-full max-w-[1140px] flex-1 px-4 pb-16 pt-28 sm:px-8 sm:pb-24 sm:pt-36">
        {/* Admin-only controls: client island checks public.admins after mount
            so this page stays statically cached and cookie-free */}
        <AdminEventActions
          eventId={event.id}
          eventName={event.name}
          photoUrls={event.photos}
        />

        <article>
          {/* Status & Sport Badges */}
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <span className="bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#F5F3EF]">
              {event.sport} · Pune
            </span>
            <span
              className={`px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider ${statusClass}`}
            >
              {statusLabel}
            </span>
            {event.capacity ? (
              <span className="bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white/80">
                {event.capacity} spots
              </span>
            ) : null}
          </div>

          {/* Single Clear H1 */}
          <h1 className="mb-4 font-sans text-[34px] font-black uppercase leading-[0.94] tracking-[-0.04em] text-[#F5F3EF] sm:text-[52px] md:text-[62px]">
            {event.name}
          </h1>

          {/* Quick jump to tickets — the portrait gallery makes the ticket
              section taller to scroll past on phones */}
          {tiers.length > 0 && canPurchase && (
            <div className="mb-6 flex flex-wrap items-center gap-3 sm:mb-8">
              <a
                href="#event-tickets"
                className="inline-flex h-10 items-center gap-2 bg-[#FF4438] px-4 text-[11px] font-extrabold uppercase tracking-[-0.01em] text-white transition-colors hover:bg-[#e63a2f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <Ticket className="size-4" aria-hidden="true" />
                {ticketCtaLabel}
              </a>
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/45">
                {tiers.length} tier{tiers.length === 1 ? "" : "s"} ·{" "}
                {event.capacity ? `${event.capacity} spots` : location}
              </span>
            </div>
          )}

          {/* Event Hero Photographs — portrait 4:5 carousel for CMS uploads */}
          <div className="mb-8 sm:mb-10">
            <EventGallery
              photos={event.photos}
              eventName={event.name}
              frameColor="#FF4438"
              past={past}
              priority
              portrait
            />
          </div>

          {/* Mobile order: Session Details → Tickets → About → How to Join.
              Desktop: Tickets/About/Join left, Session Details right (sticky). */}
          <div className="grid grid-cols-1 items-start gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Session Details — first on mobile; right column on desktop */}
            <aside
              aria-label="Event Schedule and Location"
              className="flex flex-col gap-3.5 border border-white/10 bg-[#16131d] p-3.5 sm:gap-5 sm:p-6 lg:sticky lg:top-28 lg:col-span-5 lg:col-start-8 lg:row-start-1"
            >
              <h2 className="border-b border-white/10 pb-2.5 font-sans text-[17px] font-black uppercase tracking-[-0.02em] text-[#F5F3EF] sm:pb-3 sm:text-[18px]">
                Session Details
              </h2>

              <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:gap-y-5">
                <div>
                  <h3 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#FF4438]">
                    Date &amp; Schedule
                  </h3>
                  <p className="text-[14px] font-bold leading-snug text-[#F5F3EF] sm:text-[15px]">
                    {dateDisplay}
                    {past ? (isCompleted ? " (Completed)" : " (Ended)") : ""}
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-white/70 sm:text-[13.5px]">
                    {timeDisplay}
                  </p>
                </div>

                <div>
                  <h3 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#FF4438]">
                    Capacity
                  </h3>
                  <p className="text-[14px] font-bold leading-snug text-[#F5F3EF] sm:text-[15px]">
                    {event.capacity ? `${event.capacity} spots` : "Not specified"}
                  </p>
                </div>

                <div className="col-span-2">
                  <h3 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#FF4438]">
                    Venue &amp; Location
                  </h3>
                  <p className="text-[14px] font-bold leading-snug text-[#F5F3EF] sm:text-[15px]">
                    {location}
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-white/70 sm:text-[13.5px]">
                    Pune, Maharashtra
                  </p>
                  {event.mapUrl && (
                    <a
                      href={event.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-block text-[11.5px] font-extrabold uppercase tracking-wider text-[#FF4438] transition-colors hover:text-white sm:text-[12px]"
                    >
                      Open in Google Maps →
                    </a>
                  )}
                </div>

                <div className="col-span-2">
                  <h3 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#FF4438]">
                    Organiser
                  </h3>
                  <p className="text-[14px] font-bold leading-snug text-[#F5F3EF] sm:text-[15px]">
                    Fleet Pune (@fleet.pune)
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-white/70 sm:text-[13.5px]">
                    Pune Sports &amp; Social Community
                  </p>
                </div>
              </div>
            </aside>

            {/* Main column — Tickets first so buying doesn't need a long scroll */}
            <div className="flex flex-col gap-8 lg:col-span-7 lg:col-start-1 lg:row-start-1">
              {tiers.length > 0 && (
                <TicketPurchaseSection
                  event={{ id: event.id, slug: event.slug, name: event.name }}
                  tiers={tiers.map((tier) => ({
                    id: tier.id,
                    name: tier.name,
                    description: tier.description,
                    capacity: tier.capacity,
                    price: tier.price,
                    spotsLeft: tier.spotsLeft,
                  }))}
                  canPurchase={canPurchase}
                />
              )}

              <section aria-labelledby="event-about-heading">
                <h2
                  id="event-about-heading"
                  className="mb-3 font-sans text-[20px] font-black uppercase tracking-[-0.03em] text-[#F5F3EF] sm:text-[24px]"
                >
                  About This Fleet Pune Event
                </h2>
                {event.description.trim() ? (
                  <MarkdownContent className="text-[15.5px] text-white/85 sm:text-[16.5px]">
                    {event.description}
                  </MarkdownContent>
                ) : (
                  <p className="text-[15.5px] leading-[1.7] text-white/70 sm:text-[16.5px]">
                    Full event details will be announced soon.
                  </p>
                )}
              </section>

              <section
                aria-labelledby="event-join-heading"
                className="border border-white/10 bg-[#16131d] p-4 sm:p-6"
              >
                <h2
                  id="event-join-heading"
                  className="mb-2 font-sans text-[18px] font-black uppercase tracking-[-0.02em] text-[#F5F3EF] sm:text-[20px]"
                >
                  {past || isCompleted
                    ? "Past Event — Join Upcoming Fleet Sessions"
                    : "How to Join"}
                </h2>
                <p className="mb-5 text-[14px] leading-[1.65] text-white/75 sm:text-[14.5px]">
                  {past || isCompleted
                    ? `This session on ${dateDisplay} at ${location} has concluded. Follow Fleet Pune on AroundU or join our WhatsApp crew to hear about the next run or match first.`
                    : `Show up on ${dateDisplay} at ${location}. Open the map for directions, or join the WhatsApp crew / AroundU to stay in the loop about timings and meetups.`}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  {event.mapUrl && (
                    <SlideArrowButton
                      label="GET DIRECTIONS"
                      href={event.mapUrl}
                      external
                      bgColor="#FF4438"
                      textColor="#ffffff"
                    />
                  )}
                  {event.driveUrl && (
                    <SlideArrowButton
                      label="VIEW EVENT GALLERY"
                      href={event.driveUrl}
                      external
                      bgColor="#221e2b"
                      textColor="#ffffff"
                    />
                  )}
                  <SlideArrowButton
                    label="JOIN WHATSAPP CREW"
                    href={FLEET_SOCIAL_LINKS.whatsapp}
                    external
                    bgColor={event.mapUrl || event.driveUrl ? "#221e2b" : "#FF4438"}
                    textColor="#ffffff"
                  />
                  <SlideArrowButton
                    label="CLUB ON AROUNDU"
                    href={FLEET_SOCIAL_LINKS.aroundu}
                    external
                    bgColor="#221e2b"
                    textColor="#ffffff"
                  />
                </div>
              </section>
            </div>
          </div>
        </article>

        {/* Back to all events */}
        <section
          aria-labelledby="more-events-heading"
          className="mt-16 border-t border-white/15 pt-10 sm:mt-20"
        >
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <h2
                id="more-events-heading"
                className="font-sans text-[22px] font-black uppercase tracking-[-0.03em] text-[#F5F3EF] sm:text-[28px]"
              >
                More Fleet Pune Events &amp; Sports Sessions
              </h2>
              <p className="mt-1 text-[14px] text-white/65">
                Browse every upcoming run, match and meetup — newest first.
              </p>
            </div>
            <SlideArrowButton
              label="ALL EVENTS"
              href="/events"
              external={false}
              bgColor="#FF4438"
              textColor="#ffffff"
            />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
