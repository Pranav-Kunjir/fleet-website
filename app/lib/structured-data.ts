import {
  DEFAULT_DESCRIPTION,
  FLEET_SOCIAL_LINKS,
  SITE_NAME,
  SITE_URL,
} from "@/app/lib/site";
import { isEventExpired, type FleetEventRecord } from "@/app/lib/events";

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

/**
 * Organization / SportsClub JSON-LD schema for Fleet Pune.
 * Uses only verified information present in the application.
 */
export function getOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "SportsClub",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    alternateName: "Fleet Club Pune",
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/fleet-logo.svg`,
    },
    description: DEFAULT_DESCRIPTION,
    areaServed: {
      "@type": "City",
      name: "Pune",
      containedInPlace: {
        "@type": "AdministrativeArea",
        name: "Maharashtra, India",
      },
    },
    location: {
      "@type": "Place",
      name: "Pune, Maharashtra, India",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Pune",
        addressRegion: "Maharashtra",
        addressCountry: "IN",
      },
    },
    knowsAbout: [
      "Running clubs in Pune",
      "Sports community in Pune",
      "Turf football in Pune",
      "Box cricket in Pune",
      "Badminton in Pune",
      "Pickleball in Pune",
      "Cycling groups in Pune",
      "Weekend social sports events in Pune",
    ],
    sameAs: [FLEET_SOCIAL_LINKS.instagram, FLEET_SOCIAL_LINKS.aroundu],
  };
}

/**
 * WebSite JSON-LD schema for https://fleetpune.in.
 */
export function getWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    inLanguage: "en-IN",
    publisher: {
      "@id": `${SITE_URL}/#organization`,
    },
  };
}

/**
 * BreadcrumbList JSON-LD schema for any page hierarchy.
 */
export function getBreadcrumbSchema(items: BreadcrumbEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path.startsWith("http")
        ? item.path
        : `${SITE_URL}${item.path === "/" ? "" : item.path}`,
    })),
  };
}

/**
 * Dynamic Event (SportsEvent) JSON-LD schema built strictly from an event record.
 * Does not invent ticket prices, street addresses, ratings or dates.
 */
export function getEventSchema(
  event: FleetEventRecord,
  referenceDate?: Date
) {
  const eventUrl = `${SITE_URL}/events/${event.slug}`;
  const expired = isEventExpired(event, referenceDate);

  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    "@id": `${eventUrl}#event`,
    name: event.name,
    description: event.description,
    url: eventUrl,
    sport: event.sport,
    image: [event.imageSrc],
    ...(event.startDate ? { startDate: event.startDate } : {}),
    ...(event.endDate ? { endDate: event.endDate } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: `${event.venueName}, ${event.locality}`,
      address: {
        "@type": "PostalAddress",
        addressLocality: event.locality,
        addressRegion: "Maharashtra",
        addressCountry: "IN",
      },
    },
    organizer: {
      "@type": "SportsClub",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
    },
    isAccessibleForFree: undefined,
    potentialAction: expired
      ? undefined
      : {
          "@type": "JoinAction",
          target: event.registrationUrl,
          name: event.registrationLabel,
        },
  };
}
