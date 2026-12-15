import Link from "next/link";
import Navbar, { BrandLogo } from "@/components/navbar/Navbar";
import Footer from "@/components/footer/Footer";
import SlideArrowButton from "@/components/ui/SlideArrowButton";
import { JsonLd } from "@/components/seo/JsonLd";
import { MarkdownContent } from "@/components/markdown-content";
import { FLEET_SOCIAL_LINKS, SITE_NAME, SITE_URL } from "@/app/lib/site";
import { getBreadcrumbSchema } from "@/app/lib/structured-data";
import {
  formatEventDate,
  formatEventTimeRange,
  formatPriceInr,
  markdownToPlainText,
  type DbEvent,
  type DbTicketTier,
} from "@/app/lib/db-events";

interface DbEventDetailProps {
  event: DbEvent;
  tiers: DbTicketTier[];
  /** True when event_date is before today's date in Pune. */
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
  const [heroPhoto, ...galleryPhotos] = event.photos;
  const isCompleted = event.status === "completed";
  const isSoldOut = event.status === "sold_out";

  let statusLabel = "Upcoming Event";
  let statusClass = "bg-[#FF4438] text-white";
  if (past || isCompleted) {
    statusLabel = "Past Event · Completed";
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
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 text-[12px] font-bold uppercase tracking-wider text-white/60"
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="transition-colors hover:text-white">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href="/events"
                className="transition-colors hover:text-white"
              >
                Events
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-[#FF4438]">
              {event.name}
            </li>
          </ol>
        </nav>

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
          <h1 className="mb-6 font-sans text-[34px] font-black uppercase leading-[0.94] tracking-[-0.04em] text-[#F5F3EF] sm:text-[52px] md:text-[62px]">
            {event.name}
          </h1>

          {/* Event Hero Photograph / Gallery */}
          {heroPhoto ? (
            <div className="mb-8 sm:mb-10">
              <div className="mb-2.5 bg-[#FF4438] p-2.5 shadow-[0_22px_60px_rgba(0,0,0,0.45)] sm:mb-3.5 sm:p-3.5">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#1a1a1a]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroPhoto}
                    alt={`${event.name} event photo`}
                    width={1400}
                    height={788}
                    fetchPriority="high"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              {galleryPhotos.length > 0 && (
                <ul
                  aria-label={`${event.name} photo gallery`}
                  className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5"
                >
                  {galleryPhotos.map((photoUrl, index) => (
                    <li key={photoUrl}>
                      <a
                        href={photoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open photo ${index + 2} of ${event.name} in a new tab`}
                        className="group relative block aspect-[4/3] w-full overflow-hidden border border-white/10 bg-[#1a1a1a] transition-colors hover:border-[#FF4438]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photoUrl}
                          alt={`${event.name} photo ${index + 2}`}
                          width={420}
                          height={315}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="mb-8 flex aspect-[16/7] w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_30%_20%,rgba(255,68,56,0.35),transparent_55%),linear-gradient(135deg,#1b1626,#0d0a12)] px-6 text-center sm:mb-10">
              <span className="font-script text-[44px] leading-none text-[#F5F3EF]">
                Fleet Pune
              </span>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/50">
                Event photos coming soon
              </span>
            </div>
          )}

          {/* Event Description + Tickets | Structured Details */}
          <div className="grid grid-cols-1 items-start gap-8 sm:gap-10 lg:grid-cols-12">
            <div className="flex flex-col gap-8 lg:col-span-7">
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

              {tiers.length > 0 && (
                <section aria-labelledby="event-tickets-heading">
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                    <h2
                      id="event-tickets-heading"
                      className="font-sans text-[20px] font-black uppercase tracking-[-0.03em] text-[#F5F3EF] sm:text-[24px]"
                    >
                      Tickets
                    </h2>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/45">
                      {tiers.length} tier{tiers.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {tiers.map((tier) => {
                      const remaining = Math.max(
                        0,
                        tier.capacity - tier.reservedCount,
                      );
                      return (
                        <li
                          key={tier.id}
                          className="flex flex-col gap-1.5 border border-white/10 bg-[#16131d] p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="font-sans text-[16px] font-black uppercase leading-tight tracking-[-0.02em] text-[#F5F3EF]">
                              {tier.name}
                            </h3>
                            <span
                              className={`shrink-0 px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-tight ${
                                tier.price > 0
                                  ? "bg-[#FF4438] text-white"
                                  : "bg-white/10 text-[#F5F3EF]"
                              }`}
                            >
                              {formatPriceInr(tier.price)}
                            </span>
                          </div>
                          {tier.description && (
                            <p className="text-[13.5px] leading-relaxed text-white/70">
                              {tier.description}
                            </p>
                          )}
                          <p className="mt-auto pt-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
                            {remaining > 0
                              ? `${remaining} of ${tier.capacity} spots left`
                              : "Sold out"}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              <section
                aria-labelledby="event-join-heading"
                className="border border-white/10 bg-[#16131d] p-5 sm:p-6"
              >
                <h2
                  id="event-join-heading"
                  className="mb-2 font-sans text-[18px] font-black uppercase tracking-[-0.02em] text-[#F5F3EF] sm:text-[20px]"
                >
                  {past || isCompleted
                    ? "Past Event — Join Upcoming Fleet Sessions"
                    : "How to Join"}
                </h2>
                <p className="mb-5 text-[14.5px] leading-[1.65] text-white/75">
                  {past || isCompleted
                    ? `This session on ${dateDisplay} at ${location} has concluded. Follow Fleet Pune on AroundU or join our WhatsApp crew to hear about the next run or match first.`
                    : `Show up on ${dateDisplay} at ${location}. Open the map for directions, or join the WhatsApp crew / AroundU to stay in the loop about timings and meetups.`}
                </p>

                <div className="flex flex-wrap items-center gap-3">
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

            {/* Right: Structured Event Metadata Box */}
            <aside
              aria-label="Event Schedule and Location"
              className="flex flex-col gap-5 border border-white/10 bg-[#16131d] p-5 sm:p-6 lg:col-span-5"
            >
              <h2 className="border-b border-white/10 pb-3 font-sans text-[18px] font-black uppercase tracking-[-0.02em] text-[#F5F3EF]">
                Session Details
              </h2>

              <div>
                <h3 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#FF4438]">
                  Date &amp; Schedule
                </h3>
                <p className="text-[15px] font-bold text-[#F5F3EF]">
                  {dateDisplay}
                  {past || isCompleted ? " (Completed)" : ""}
                </p>
                <p className="mt-0.5 text-[13.5px] text-white/70">
                  {timeDisplay}
                </p>
              </div>

              <div>
                <h3 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#FF4438]">
                  Venue &amp; Location
                </h3>
                <p className="text-[15px] font-bold text-[#F5F3EF]">
                  {location}
                </p>
                <p className="mt-0.5 text-[13.5px] text-white/70">
                  Pune, Maharashtra
                </p>
                {event.mapUrl && (
                  <a
                    href={event.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-[12px] font-extrabold uppercase tracking-wider text-[#FF4438] transition-colors hover:text-white"
                  >
                    Open in Google Maps →
                  </a>
                )}
              </div>

              <div>
                <h3 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#FF4438]">
                  Capacity
                </h3>
                <p className="text-[15px] font-bold text-[#F5F3EF]">
                  {event.capacity ? `${event.capacity} spots` : "Not specified"}
                </p>
              </div>

              <div>
                <h3 className="mb-1 text-[11px] font-extrabold uppercase tracking-wider text-[#FF4438]">
                  Organiser
                </h3>
                <p className="text-[15px] font-bold text-[#F5F3EF]">
                  Fleet Pune (@fleet.pune)
                </p>
                <p className="mt-0.5 text-[13.5px] text-white/70">
                  Pune Sports &amp; Social Community
                </p>
              </div>
            </aside>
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
