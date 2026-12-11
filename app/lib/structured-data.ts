import {
  DEFAULT_DESCRIPTION,
  FLEET_PRESS_FEATURE,
  FLEET_SOCIAL_LINKS,
  SITE_ALTERNATE_NAMES,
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
    alternateName: SITE_ALTERNATE_NAMES,
    slogan: "Start anywhere, celebrate together",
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
      "Sporting community in Pune",
      "Pune Fleet",
      "Turf football in Pune",
      "Box cricket in Pune",
      "Badminton in Pune",
      "Pickleball in Pune",
      "Cycling groups in Pune",
      "Weekend social sports events in Pune",
    ],
    subjectOf: [
      {
        "@type": "NewsArticle",
        headline: FLEET_PRESS_FEATURE.headline,
        url: FLEET_PRESS_FEATURE.url,
        datePublished: FLEET_PRESS_FEATURE.datePublished,
        publisher: {
          "@type": "Organization",
          name: FLEET_PRESS_FEATURE.publisher,
        },
      },
    ],
    sameAs: [FLEET_SOCIAL_LINKS.instagram, FLEET_SOCIAL_LINKS.aroundu],
  };
}

/**
 * WebSite JSON-LD schema for https://www.fleetpune.in.
 */
export function getWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    alternateName: ["Pune Fleet", "Fleet Pune Sports Community"],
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
 *
 * Returns `null` when the event has no confirmed `startDate`. Google requires
 * `startDate` for Event rich results, so publishing an Event without one is
 * invalid and triggers a critical Search Console error.
 */
export function getEventSchema(
  event: FleetEventRecord,
  referenceDate?: Date
): Record<string, unknown> | null {
  if (!event.startDate) return null;

  const eventUrl = `${SITE_URL}/events/${event.slug}`;
  const expired = isEventExpired(event, referenceDate);

  const offers =
    event.price !== undefined
      ? {
          "@type": "Offer",
          url: event.registrationUrl,
          price: event.price,
          priceCurrency: "INR",
          availability: "https://schema.org/InStock",
        }
      : event.isFree
        ? {
            "@type": "Offer",
            url: event.registrationUrl,
            price: 0,
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
          }
        : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    "@id": `${eventUrl}#event`,
    name: event.name,
    description: event.description,
    url: eventUrl,
    sport: event.sport,
    image: [event.imageSrc],
    startDate: event.startDate,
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
    performer: {
      "@type": "SportsClub",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
    },
    ...(event.isFree !== undefined
      ? { isAccessibleForFree: event.isFree }
      : {}),
    ...(offers ? { offers } : {}),
    ...(expired
      ? {}
      : {
          potentialAction: {
            "@type": "JoinAction",
            target: event.registrationUrl,
            name: event.registrationLabel,
          },
        }),
  };
}

/**
 * WebPage JSON-LD for event pages that have no confirmed date.
 * Recurring sessions use this instead of an invalid Event schema.
 */
export function getWebPageSchema({
  name,
  description,
  path,
  dateModified,
}: {
  name: string;
  description: string;
  path: string;
  dateModified?: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name,
    description,
    url: `${SITE_URL}${path}`,
    inLanguage: "en-IN",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${SITE_URL}/#organization` },
    ...(dateModified ? { dateModified } : {}),
  };
}
