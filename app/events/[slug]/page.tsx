import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import Navbar, { BrandLogo } from "@/components/navbar/Navbar";
import Footer from "@/components/footer/Footer";
import SlideArrowButton from "@/components/ui/SlideArrowButton";
import { JsonLd } from "@/components/seo/JsonLd";
import DbEventDetail from "@/components/events/DbEventDetail";
import EventGallery from "@/components/events/EventGallery";
import {
  FLEET_EVENTS,
  getEventBySlug,
  isEventExpired,
  type FleetEventRecord,
} from "@/app/lib/events";
import {
  currentTimeMs,
  getPublicEventBySlug,
  isEventPast,
  plainTextExcerpt,
} from "@/app/lib/db-events";
import { getCurrentAdmin } from "@/app/lib/auth";
import { FLEET_SOCIAL_LINKS, SITE_NAME, SITE_URL } from "@/app/lib/site";
import {
  getBreadcrumbSchema,
  getEventSchema,
  getWebPageSchema,
} from "@/app/lib/structured-data";

// Dynamic route: handles the built-in FLEET_EVENTS slugs and any event created
// through the admin CMS (public.events). Blocks on the server so the DB lookup
// can run before metadata/HTML are produced.
export const instant = false;

function staticEventMetadata(event: FleetEventRecord): Metadata {
  const eventUrl = `${SITE_URL}/events/${event.slug}`;

  return {
    title: event.name,
    description: event.seoDescription,
    keywords: [
      event.name,
      event.sport,
      `${event.sport} in Pune`,
      `${event.locality} Pune`,
      "Fleet Pune",
      "Pune Fleet",
      "sporting community in Pune",
      "sports events in Pune",
    ],
    alternates: {
      canonical: `/events/${event.slug}`,
    },
    openGraph: {
      type: "article",
      locale: "en_IN",
      url: eventUrl,
      siteName: SITE_NAME,
      title: `${event.name} | ${SITE_NAME}`,
      description: event.seoDescription,
      images: [
        {
          url: event.imageSrc,
          width: 1400,
          height: 875,
          alt: event.imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${event.name} | ${SITE_NAME}`,
      description: event.seoDescription,
      images: [event.imageSrc],
    },
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  // 1. Built-in static events keep their existing metadata.
  const staticEvent = getEventBySlug(slug);
  if (staticEvent) {
    return staticEventMetadata(staticEvent);
  }

  // 2. Events created through the dashboard CMS.
  const found = await getPublicEventBySlug(slug);
  if (!found) {
    // notFound() is allowed in generateMetadata and runs before the loading
    // skeleton is committed, so unknown slugs still answer with a real 404
    // HTTP status (instead of a streamed 200 + client-side not-found swap).
    notFound();
  }

  const { event } = found;
  const eventUrl = `${SITE_URL}/events/${event.slug}`;
  const description =
    plainTextExcerpt(event.description, 155) ||
    `${event.name} with Fleet Pune — ${event.sport} event in Pune.`;
  const heroPhoto = event.photos[0];

  return {
    title: event.name,
    description,
    keywords: [
      event.name,
      event.sport,
      `${event.sport} in Pune`,
      event.locationName ?? "Pune",
      "Fleet Pune",
      "Pune Fleet",
      "sporting community in Pune",
      "sports events in Pune",
    ],
    alternates: {
      canonical: `/events/${event.slug}`,
    },
    openGraph: {
      type: "article",
      locale: "en_IN",
      url: eventUrl,
      siteName: SITE_NAME,
      title: `${event.name} | ${SITE_NAME}`,
      description,
      ...(heroPhoto
        ? {
            images: [
              {
                url: heroPhoto,
                alt: `${event.name} event photo`,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${event.name} | ${SITE_NAME}`,
      description,
      ...(heroPhoto ? { images: [heroPhoto] } : {}),
    },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Request-time render so the DB lookup and "today" comparison never run during
  // prerender (see the blocking-prerender-current-time guidance).
  await io();

  // Built-in static events render exactly as before.
  const staticEvent = getEventBySlug(slug);
  if (staticEvent) {
    return <StaticEventDetail event={staticEvent} />;
  }

  // Dashboard-created events are read from public.events (+ public.ticket_tiers).
  const found = await getPublicEventBySlug(slug);
  if (!found) {
    notFound();
  }

  // "Past" flips as soon as the event's end time (Asia/Kolkata) has passed.
  const past = isEventPast(found.event, currentTimeMs());
  // Admin controls are rendered only for accounts present in public.admins.
  const isAdmin = Boolean(await getCurrentAdmin());

  return (
    <DbEventDetail
      event={found.event}
      tiers={found.tiers}
      past={past}
      isAdmin={isAdmin}
    />
  );
}

function StaticEventDetail({ event }: { event: FleetEventRecord }) {
  const expired = isEventExpired(event);
  const relatedEvents = FLEET_EVENTS.filter((item) => item.slug !== event.slug);

  const breadcrumbJsonLd = getBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Events", path: "/events" },
    { name: event.name, path: `/events/${event.slug}` },
  ]);

  const eventJsonLd =
    getEventSchema(event) ??
    getWebPageSchema({
      name: event.name,
      description: event.seoDescription,
      path: `/events/${event.slug}`,
      dateModified: event.updatedAt,
    });

  return (
    <div className="relative min-h-screen flex flex-col bg-[#0d0a12] text-[#F5F3EF]">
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

      <main className="relative z-10 flex-1 w-full max-w-[1140px] mx-auto px-4 sm:px-8 pt-28 sm:pt-36 pb-16 sm:pb-24">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="text-[12px] font-bold uppercase tracking-wider text-white/60 mb-6"
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                href="/events"
                className="hover:text-white transition-colors"
              >
                Events
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-[#FF4438]">
              {event.title}
            </li>
          </ol>
        </nav>

        <article>
          {/* Status & Sport Badges */}
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <span className="bg-white/10 text-[#F5F3EF] text-[11px] font-extrabold uppercase tracking-wider px-3 py-1">
              {event.sport} · Pune
            </span>
            <span
              className={`text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 ${
                expired
                  ? "bg-white/15 text-white/80"
                  : "bg-[#FF4438] text-white"
              }`}
            >
              {expired
                ? "Past Event · Completed"
                : "Active Community Session"}
            </span>
          </div>

          {/* Single Clear H1 */}
          <h1 className="font-sans font-black uppercase text-[34px] sm:text-[52px] md:text-[62px] leading-[0.94] tracking-[-0.04em] text-[#F5F3EF] mb-6">
            {event.name}
          </h1>

          {/* Event Hero Photograph */}
          <div className="mb-8 sm:mb-10">
            <EventGallery
              photos={[event.imageSrc]}
              eventName={event.name}
              frameColor={event.frameColor}
              past={expired}
              priority
            />
          </div>

          {/* Event Key Details + Description Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-start">
            {/* Left: Description & Registration Info */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <section aria-labelledby="event-about-heading">
                <h2
                  id="event-about-heading"
                  className="font-sans font-black uppercase text-[20px] sm:text-[24px] tracking-[-0.03em] text-[#F5F3EF] mb-3"
                >
                  About This Fleet Pune Session
                </h2>
                <p className="text-[15.5px] sm:text-[16.5px] leading-[1.7] text-white/85">
                  {event.description}
                </p>
              </section>

              <section
                aria-labelledby="event-registration-heading"
                className="bg-[#16131d] border border-white/10 p-5 sm:p-6"
              >
                <h2
                  id="event-registration-heading"
                  className="font-sans font-black uppercase text-[18px] sm:text-[20px] tracking-[-0.02em] text-[#F5F3EF] mb-2"
                >
                  {expired
                    ? "Past Event — Join Upcoming Fleet Sessions"
                    : "Registration & How to Join"}
                </h2>
                <p className="text-[14.5px] leading-[1.65] text-white/75 mb-5">
                  {expired
                    ? `This session on ${event.dateDisplay} at ${event.venueName} has concluded. Follow Fleet Pune on AroundU or join our WhatsApp crew to get notified about upcoming runs and weekend sports meetups in Pune.`
                    : event.registrationInfo}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <SlideArrowButton
                    label={
                      expired ? "UPCOMING ON AROUNDU" : event.registrationLabel
                    }
                    href={event.registrationUrl}
                    external
                    bgColor="#FF4438"
                    textColor="#ffffff"
                  />
                  <SlideArrowButton
                    label="JOIN WHATSAPP CREW"
                    href={FLEET_SOCIAL_LINKS.whatsapp}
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
              className="lg:col-span-5 bg-[#16131d] border border-white/10 p-5 sm:p-6 flex flex-col gap-5"
            >
              <h2 className="font-sans font-black uppercase text-[18px] tracking-[-0.02em] text-[#F5F3EF] pb-3 border-b border-white/10">
                Session Details
              </h2>

              <div>
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF4438] mb-1">
                  Date &amp; Schedule
                </h3>
                <p className="text-[15px] font-bold text-[#F5F3EF]">
                  {event.dateDisplay}
                  {expired ? " (Completed)" : ""}
                </p>
                <p className="text-[13.5px] text-white/70 mt-0.5">
                  {event.timeDisplay}
                </p>
              </div>

              <div>
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF4438] mb-1">
                  Venue &amp; Location
                </h3>
                <p className="text-[15px] font-bold text-[#F5F3EF]">
                  {event.venueName}
                </p>
                <p className="text-[13.5px] text-white/70 mt-0.5">
                  {event.locality}, {event.city}
                </p>
              </div>

              <div>
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF4438] mb-1">
                  Organiser
                </h3>
                <p className="text-[15px] font-bold text-[#F5F3EF]">
                  Fleet Pune (@fleet.pune)
                </p>
                <p className="text-[13.5px] text-white/70 mt-0.5">
                  Pune Sports &amp; Social Community
                </p>
              </div>
            </aside>
          </div>
        </article>

        {/* Internal Links to Related Fleet Pune Events */}
        {relatedEvents.length > 0 && (
          <section
            aria-labelledby="related-events-heading"
            className="mt-16 sm:mt-20 pt-10 border-t border-white/15"
          >
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2
                id="related-events-heading"
                className="font-sans font-black uppercase text-[22px] sm:text-[28px] tracking-[-0.03em] text-[#F5F3EF]"
              >
                More Fleet Pune Events &amp; Sports Sessions
              </h2>
              <Link
                href="/events"
                className="text-[12px] font-extrabold uppercase tracking-wider text-[#FF4438] hover:text-white transition-colors"
              >
                All Events →
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {relatedEvents.map((item) => (
                <Link
                  key={item.slug}
                  href={`/events/${item.slug}`}
                  className="group flex flex-col justify-between bg-[#16131d] border border-white/10 p-5 hover:border-[#FF4438]/60 transition-colors"
                >
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF4438]">
                      {item.sport} · {item.dateDisplay}
                    </span>
                    <h3 className="font-sans font-black uppercase text-[20px] sm:text-[22px] tracking-[-0.03em] text-[#F5F3EF] group-hover:text-[#FF4438] transition-colors mt-1 mb-2">
                      {item.name}
                    </h3>
                    <p className="text-[13.5px] text-white/70 line-clamp-2">
                      {item.seoDescription}
                    </p>
                  </div>
                  <span className="text-[12px] font-extrabold uppercase text-[#FF4438] mt-4">
                    View Session Details →
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
