import type { Metadata } from "next";
import Link from "next/link";
import Navbar, { BrandLogo } from "@/components/navbar/Navbar";
import Footer from "@/components/footer/Footer";
import SlideArrowButton from "@/components/ui/SlideArrowButton";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  getActiveEvents,
  getPastEvents,
  type FleetEventRecord,
} from "@/app/lib/events";
import { FLEET_SOCIAL_LINKS, SITE_NAME, SITE_URL } from "@/app/lib/site";
import { getBreadcrumbSchema } from "@/app/lib/structured-data";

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

function EventCard({
  event,
  isPast = false,
}: {
  event: FleetEventRecord;
  isPast?: boolean;
}) {
  return (
    <article className="group flex flex-col bg-[#16131d] border border-white/10 overflow-hidden transition-colors hover:border-[#FF4438]/60">
      <Link
        href={`/events/${event.slug}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-[#1a1a1a]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={event.imageSrc}
          alt={event.imageAlt}
          width={700}
          height={438}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="bg-[#0d0a12]/90 text-[#F5F3EF] text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 border border-white/15">
            {event.sport}
          </span>
          <span
            className={`text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 ${
              isPast
                ? "bg-white/15 text-white/80"
                : "bg-[#FF4438] text-white"
            }`}
          >
            {isPast ? "Past Event" : "Active Session"}
          </span>
        </div>
      </Link>

      <div className="flex flex-col flex-1 justify-between p-5 sm:p-6 gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#FF4438] mb-1.5">
            {event.dateDisplay} · {event.locality}, Pune
          </p>
          <h3 className="font-sans font-black uppercase text-[22px] sm:text-[26px] leading-[1.02] tracking-[-0.03em] text-[#F5F3EF] mb-2.5">
            <Link
              href={`/events/${event.slug}`}
              className="hover:text-[#FF4438] transition-colors"
            >
              {event.name}
            </Link>
          </h3>
          <p className="text-[14px] leading-[1.6] text-white/75">
            {event.description}
          </p>
        </div>

        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3 text-[12px] font-extrabold uppercase tracking-tight">
          <span className="text-white/60">{event.venueName}</span>
          <Link
            href={`/events/${event.slug}`}
            className="text-[#FF4438] hover:text-white transition-colors"
          >
            Event Details →
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function EventsIndexPage() {
  const activeEvents = getActiveEvents();
  const pastEvents = getPastEvents();

  const breadcrumbJsonLd = getBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Events", path: "/events" },
  ]);

  return (
    <div className="relative min-h-screen flex flex-col bg-[#0d0a12] text-[#F5F3EF]">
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

      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-28 sm:pt-36 pb-16 sm:pb-24">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="text-[12px] font-bold uppercase tracking-wider text-white/60 mb-6"
        >
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/" className="hover:text-white transition-colors">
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
        <header className="max-w-[820px] mb-12 sm:mb-16">
          <p className="font-serif text-[22px] sm:text-[28px] leading-tight text-[#FF4438] mb-2">
            Come alone or with a friend, leave with a crew
          </p>
          <h1 className="font-sans font-black uppercase text-[38px] sm:text-[58px] md:text-[68px] leading-[0.92] tracking-[-0.04em] text-[#F5F3EF] mb-4">
            Fleet Pune Sports Events &amp; Weekend Sessions
          </h1>
          <p className="font-sans text-[15px] sm:text-[16.5px] leading-[1.65] text-white/80">
            From early morning 3K community runs in Koregaon Park to weekend
            5v5 &amp; 7v7 turf football, box cricket, badminton, pickleball and
            social sports meetups across Pune.
          </p>
        </header>

        {/* Active & Recurring Community Sessions */}
        <section
          aria-labelledby="upcoming-events-heading"
          className="mb-16 sm:mb-20"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-8 border-b border-white/15">
            <div>
              <h2
                id="upcoming-events-heading"
                className="font-sans font-black uppercase text-[24px] sm:text-[32px] tracking-[-0.03em] text-[#F5F3EF]"
              >
                Active &amp; Recurring Weekend Sessions in Pune
              </h2>
              <p className="text-[14px] text-white/65 mt-1">
                Weekly community games and social sports sessions open for RSVP.
              </p>
            </div>
            <SlideArrowButton
              label="CLUB ON AROUNDU"
              href={FLEET_SOCIAL_LINKS.aroundu}
              external
              bgColor="#FF4438"
              textColor="#ffffff"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {activeEvents.map((event) => (
              <EventCard key={event.slug} event={event} isPast={false} />
            ))}
          </div>
        </section>

        {/* Past / Completed Events Archive */}
        {pastEvents.length > 0 && (
          <section aria-labelledby="past-events-heading">
            <div className="pb-5 mb-8 border-b border-white/15">
              <h2
                id="past-events-heading"
                className="font-sans font-black uppercase text-[22px] sm:text-[28px] tracking-[-0.03em] text-white/90"
              >
                Past Community Runs &amp; Events Archive
              </h2>
              <p className="text-[14px] text-white/60 mt-1">
                Completed Fleet Pune sessions. These events have already taken
                place.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {pastEvents.map((event) => (
                <EventCard key={event.slug} event={event} isPast />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
