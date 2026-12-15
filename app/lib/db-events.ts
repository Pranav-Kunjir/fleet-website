import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

/** Statuses that are safe to show on the public site. Drafts never are. */
export const PUBLIC_EVENT_STATUSES = ["published", "sold_out", "completed"] as const;

const EVENT_COLUMNS =
  "id, event_name, event_slug, event_sport, event_description, event_date, event_start_time, event_end_time, event_location_name, event_map_url, event_drive, event_cap, event_status, event_photos, created_at";

const TIER_COLUMNS =
  "id, event_id, ticket_name, ticket_description, ticket_cap, ticket_price, reserved_count, created_at";

export interface DbEvent {
  id: string;
  slug: string;
  name: string;
  sport: string;
  description: string;
  /** YYYY-MM-DD (Postgres `date`) */
  date: string;
  /** HH:MM:SS (Postgres `time`) or null */
  startTime: string | null;
  endTime: string | null;
  locationName: string | null;
  mapUrl: string | null;
  driveUrl: string | null;
  capacity: number | null;
  status: string;
  photos: string[];
  createdAt: string;
}

export interface DbTicketTier {
  id: string;
  eventId: string;
  name: string;
  description: string | null;
  capacity: number;
  price: number;
  reservedCount: number;
}

interface DbEventRow {
  id: string;
  event_name: string | null;
  event_slug: string | null;
  event_sport: string | null;
  event_description: string | null;
  event_date: string | null;
  event_start_time: string | null;
  event_end_time: string | null;
  event_location_name: string | null;
  event_map_url: string | null;
  event_drive: string | null;
  event_cap: number | null;
  event_status: string | null;
  event_photos: unknown;
  created_at: string | null;
}

interface DbTicketTierRow {
  id: string;
  event_id: string;
  ticket_name: string;
  ticket_description: string | null;
  ticket_cap: number;
  ticket_price: number;
  reserved_count: number;
}

function normalizePhotos(value: unknown): string[] {
  let parsed: unknown = value;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item): item is string => typeof item === "string" && item.length > 0,
  );
}

function mapEventRow(row: DbEventRow): DbEvent {
  return {
    id: row.id,
    slug: row.event_slug ?? "",
    name: row.event_name ?? "Untitled event",
    sport: row.event_sport ?? "Event",
    description: row.event_description ?? "",
    date: row.event_date ?? "",
    startTime: row.event_start_time,
    endTime: row.event_end_time,
    locationName: row.event_location_name,
    mapUrl: row.event_map_url,
    driveUrl: row.event_drive,
    capacity: row.event_cap,
    status: row.event_status ?? "published",
    photos: normalizePhotos(row.event_photos),
    createdAt: row.created_at ?? "",
  };
}

function mapTierRow(row: DbTicketTierRow): DbTicketTier {
  return {
    id: row.id,
    eventId: row.event_id,
    name: row.ticket_name,
    description: row.ticket_description,
    capacity: row.ticket_cap,
    price: row.ticket_price,
    reservedCount: row.reserved_count ?? 0,
  };
}

/**
 * Every public event, newest → oldest (event_date descending, then start time).
 *
 * `event_status` is filtered explicitly so a signed-in admin (whose RLS lets
 * them read drafts) still only sees published-family events on the public page.
 */
export async function getPublicEvents(): Promise<DbEvent[]> {
  const supabase = createClient(await cookies());
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .in("event_status", [...PUBLIC_EVENT_STATUSES])
    .order("event_date", { ascending: false, nullsFirst: false })
    .order("event_start_time", { ascending: false, nullsFirst: false });

  if (error) {
    console.error(`[events] Could not load public events: ${error.message}`);
    return [];
  }

  return ((data ?? []) as DbEventRow[])
    .map(mapEventRow)
    .filter((event) => event.slug.length > 0);
}

/** One public event by slug plus its ticket tiers (empty when none/RLS hidden). */
export async function getPublicEventBySlug(
  slug: string,
): Promise<{ event: DbEvent; tiers: DbTicketTier[] } | null> {
  const supabase = createClient(await cookies());
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("event_slug", slug)
    .in("event_status", [...PUBLIC_EVENT_STATUSES])
    .limit(1);

  if (error) {
    console.error(`[events] Could not load event "${slug}": ${error.message}`);
    return null;
  }

  const row = ((data ?? []) as DbEventRow[])[0];
  if (!row) return null;

  const event = mapEventRow(row);

  const { data: tierData, error: tierError } = await supabase
    .from("ticket_tiers")
    .select(TIER_COLUMNS)
    .eq("event_id", event.id)
    .order("ticket_price", { ascending: true })
    .order("created_at", { ascending: true });

  if (tierError) {
    console.error(
      `[events] Could not load ticket tiers for "${slug}": ${tierError.message}`,
    );
  }

  const tiers = ((tierData ?? []) as DbTicketTierRow[]).map(mapTierRow);
  return { event, tiers };
}

/* -------------------------------------------------------------------------- */
/* Formatting helpers                                                         */
/* -------------------------------------------------------------------------- */

const DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** Today's date in Pune (Asia/Kolkata) as YYYY-MM-DD. */
export function todayInIndia(): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

/** True once the event date is strictly before today (today still counts as upcoming). */
export function isEventPast(eventDate: string, today: string): boolean {
  if (!eventDate) return false;
  return eventDate < today;
}

export function formatEventDate(eventDate: string): string {
  if (!eventDate) return "Date to be announced";
  const parsed = new Date(`${eventDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return eventDate;
  return DATE_FORMATTER.format(parsed);
}

/** "07:00:00" → "7:00 AM" */
export function formatEventTime(time: string | null): string | null {
  if (!time) return null;
  const [hourPart, minutePart] = time.split(":");
  const hours = Number(hourPart);
  const minutes = Number(minutePart ?? "0");
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function formatEventTimeRange(
  startTime: string | null,
  endTime: string | null,
): string {
  const start = formatEventTime(startTime);
  const end = formatEventTime(endTime);
  if (start && end) return `${start} – ${end}`;
  if (start) return start;
  return "Time to be announced";
}

/** Strips common Markdown syntax for plain-text excerpts and meta descriptions. */
export function markdownToPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[>*+-]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/[*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function plainTextExcerpt(markdown: string, maxLength = 170): string {
  const text = markdownToPlainText(markdown);
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}

export function formatPriceInr(price: number): string {
  if (!price || price <= 0) return "Free";
  return `₹${price.toLocaleString("en-IN")}`;
}
