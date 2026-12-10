import type { EventSlideItem } from "@/components/events/RecentEventsSection";
import { FLEET_SOCIAL_LINKS } from "@/app/lib/site";

export interface FleetEventRecord {
  /** Unique URL slug used at /events/[slug] */
  slug: string;
  /** Short display title used on cards */
  title: string;
  /** Full descriptive event name for headings and SEO */
  name: string;
  /** Card subtitle (date / time / neighborhood summary) */
  subtitle: string;
  /** Sport / activity category */
  sport: string;
  /** Accent frame color used in the event card stack */
  frameColor: string;
  /** Primary event photograph URL */
  imageSrc: string;
  /** Descriptive alt text for the event photograph */
  imageAlt: string;
  /** ISO 8601 start date-time string when a specific date is known */
  startDate?: string;
  /** ISO 8601 end date-time string when a specific date is known */
  endDate?: string;
  /**
   * Whether participation is free. Leave undefined when the fee is unknown
   * so we never publish an inaccurate price.
   */
  isFree?: boolean;
  /** Participation fee in INR. Leave undefined when unknown. */
  price?: number;
  /** Human-readable date & time display */
  dateDisplay: string;
  /** Human-readable start time display */
  timeDisplay: string;
  /** Venue name (only accurate venues present in the app) */
  venueName: string;
  /** Neighborhood or locality within Pune */
  locality: string;
  /** City and state */
  city: string;
  /** Detailed description of the event */
  description: string;
  /** SEO meta description (120-160 chars) */
  seoDescription: string;
  /** Registration / RSVP details */
  registrationInfo: string;
  /** External registration or community link */
  registrationUrl: string;
  /** CTA label for registration */
  registrationLabel: string;
  /** Hover cursor text on the homepage card */
  cursorText: string;
  /** ISO date when this record was last updated (for sitemap) */
  updatedAt: string;
}

/**
 * Authoritative Fleet Pune event records.
 * Contains only real event details present in the Fleet Pune application.
 */
export const FLEET_EVENTS: FleetEventRecord[] = [
  {
    slug: "kp-inaugural-3k-run",
    title: "KP 3K RUN · WAGHISKAR GARDEN",
    name: "KP 3K Community Run at Waghiskar Garden, Koregaon Park",
    subtitle: "1ST NOVEMBER · 7:00 AM · KOREGAON PARK",
    sport: "Running",
    frameColor: "#FF4438",
    imageSrc:
      "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=1400&q=85",
    imageAlt:
      "Fleet Pune runners gathering for the 7 AM 3K community run at Waghiskar Garden in Koregaon Park, Pune",
    startDate: "2025-11-01T07:00:00+05:30",
    endDate: "2025-11-01T09:00:00+05:30",
    isFree: true,
    dateDisplay: "1st November",
    timeDisplay: "7:00 AM IST",
    venueName: "Waghiskar Garden",
    locality: "Koregaon Park",
    city: "Pune, Maharashtra",
    description:
      "An inclusive 7:00 AM 3K morning community run by Fleet Pune starting at Waghiskar Garden in Koregaon Park. Designed for every pace — whether you are lacing up for your first 3K or running with friends before post-run conversations.",
    seoDescription:
      "KP 3K Run at Waghiskar Garden, Koregaon Park by Fleet Pune. A 7:00 AM community run in Pune open to all paces — come alone or with a friend.",
    registrationInfo:
      "RSVP and check upcoming Fleet Pune running sessions on the official Fleet Pune club page on AroundU or join the WhatsApp crew for weekend run announcements.",
    registrationUrl: FLEET_SOCIAL_LINKS.aroundu,
    registrationLabel: "JOIN ON AROUNDU",
    cursorText: "VIEW EVENT →",
    updatedAt: "2025-11-01T07:00:00+05:30",
  },
  {
    slug: "weekend-turf-football",
    title: "WEEKEND TURF FOOTBALL",
    name: "Weekend 5v5 & 7v7 Turf Football Sessions in Pune",
    subtitle: "BEYOND SPORTS · PUNE 5V5 & 7V7 SESSIONS",
    sport: "Football",
    frameColor: "#F5F3EF",
    imageSrc:
      "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=1400&q=85",
    imageAlt:
      "Weekend 5v5 and 7v7 turf football community session organised by Fleet Pune",
    dateDisplay: "Every Weekend",
    timeDisplay: "Weekend Sessions (announced on WhatsApp & AroundU)",
    venueName: "Turf Venues Across Pune",
    locality: "Pune",
    city: "Pune, Maharashtra",
    description:
      "Fleet Pune brings together football lovers across Pune for casual yet competitive 5v5 and 7v7 weekend turf football sessions. Come solo or bring a friend — teams are balanced on the spot so everyone gets quality game time and meets new people.",
    seoDescription:
      "Join Fleet Pune's weekend 5v5 and 7v7 turf football games in Pune. Meet fellow football players, join balanced pickup matches and play together.",
    registrationInfo:
      "Weekly turf slots, venue pins and player lineups are coordinated directly in the Fleet Pune WhatsApp community and listed on AroundU.",
    registrationUrl: FLEET_SOCIAL_LINKS.whatsapp,
    registrationLabel: "JOIN WHATSAPP CREW",
    cursorText: "VIEW EVENT →",
    updatedAt: "2026-01-15T07:00:00+05:30",
  },
  {
    slug: "sunday-box-cricket-social",
    title: "BOX CRICKET & COFFEE",
    name: "Sunday Box Cricket & Coffee Social Meetup in Pune",
    subtitle: "COME ALONE OR WITH A FRIEND · PUNE",
    sport: "Cricket & Social",
    frameColor: "#fee897",
    imageSrc:
      "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1400&q=85",
    imageAlt:
      "Sunday box cricket and coffee social meetup by Fleet Pune sports community",
    dateDisplay: "Weekend Social Sessions",
    timeDisplay: "Morning & Evening Weekend Slots",
    venueName: "Box Cricket Turfs Across Pune",
    locality: "Pune",
    city: "Pune, Maharashtra",
    description:
      "High-energy box cricket followed by specialty coffee and casual hangouts. Built for people who grew up playing cricket and want a welcoming weekend crew in Pune without needing to organise a full group on their own.",
    seoDescription:
      "Sunday Box Cricket & Coffee in Pune with Fleet Pune. Play high-energy box cricket, meet new people and hang out over coffee every weekend.",
    registrationInfo:
      "Check the latest session highlights on Instagram (@fleet.pune) and reserve your spot for the next box cricket meetup via AroundU or WhatsApp.",
    registrationUrl: FLEET_SOCIAL_LINKS.instagram,
    registrationLabel: "VIEW ON INSTAGRAM",
    cursorText: "VIEW EVENT →",
    updatedAt: "2026-01-15T07:00:00+05:30",
  },
];

/**
 * Determines whether an event with a fixed date has already passed.
 * Recurring community sessions without a fixed past endDate remain active.
 */
export function isEventExpired(
  event: FleetEventRecord,
  referenceDate: Date = new Date("2026-01-01T00:00:00+05:30")
): boolean {
  const dateStr = event.endDate ?? event.startDate;
  if (!dateStr) return false;
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) return false;
  return parsed < referenceDate.getTime();
}

export function getEventBySlug(slug: string): FleetEventRecord | undefined {
  return FLEET_EVENTS.find((event) => event.slug === slug);
}

export function getActiveEvents(
  referenceDate?: Date
): FleetEventRecord[] {
  return FLEET_EVENTS.filter((event) => !isEventExpired(event, referenceDate));
}

export function getPastEvents(
  referenceDate?: Date
): FleetEventRecord[] {
  return FLEET_EVENTS.filter((event) => isEventExpired(event, referenceDate));
}

/**
 * Maps Fleet event records to homepage card stack items, linking each card
 * to its crawlable internal `/events/[slug]` page.
 */
export function getHomepageEventSlides(): EventSlideItem[] {
  return FLEET_EVENTS.map((event) => ({
    id: event.slug,
    title: event.title,
    subtitle: event.subtitle,
    frameColor: event.frameColor,
    imageSrc: event.imageSrc,
    imageAlt: event.imageAlt,
    href: `/events/${event.slug}`,
    cursorText: event.cursorText,
  }));
}
