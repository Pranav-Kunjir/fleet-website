import { cache } from "react";
import { cacheLife, cacheTag, io } from "next/cache";
import { cookies } from "next/headers";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/server";

/** Statuses that are safe to show on the public site. Drafts never are. */
export const PUBLIC_EVENT_STATUSES = ["published", "sold_out", "completed"] as const;

/**
 * Cookie-less Supabase client for public reads (event list, event page,
 * ticket tiers). It never attaches the viewer's session, so supabase-js does
 * not touch auth-js session-expiry checks and never calls Date.now() during
 * metadata/prerender passes — which kept tripping Cache Components' unstable
 * value check whenever a signed-in admin opened an event page. Queries run as
 * the `anon` role and rely on the public read RLS policies.
 */
function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}

const EVENT_BASE_COLUMNS =
  "id, event_name, event_slug, event_sport, event_description, event_date, event_start_time, event_end_time, event_location_name, event_map_url, event_drive, event_cap, event_status, event_photos, created_at";
const EVENT_COLUMNS = `${EVENT_BASE_COLUMNS}, ticket_release_mode`;

const TIER_BASE_COLUMNS =
  "id, event_id, ticket_name, ticket_description, ticket_cap, ticket_price, reserved_count, created_at";
const TIER_COLUMNS = `${TIER_BASE_COLUMNS}, is_visible, max_per_order, release_order`;

/**
 * Event page query: pulls the event row and its ticket tiers through the
 * ticket_tiers.event_id foreign key in ONE PostgREST round trip instead of
 * separate events → ticket_tiers requests. The BASE variant keeps the app
 * working if the dynamic-release SQL migration hasn't been run yet.
 */
const PUBLIC_EVENT_DETAIL_COLUMNS = `${EVENT_COLUMNS}, ticket_tiers(${TIER_COLUMNS})`;
const PUBLIC_EVENT_DETAIL_BASE_COLUMNS = `${EVENT_BASE_COLUMNS}, ticket_tiers(${TIER_BASE_COLUMNS})`;

export type TicketReleaseMode = "standard" | "dynamic";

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
  /**
   * 'dynamic' shows one visible ticket tier at a time (next visible tier
   * appears when the current one sells out); 'standard' shows every visible
   * tier at once.
   */
  ticketReleaseMode: TicketReleaseMode;
}

export interface DbTicketTier {
  id: string;
  eventId: string;
  name: string;
  description: string | null;
  capacity: number;
  price: number;
  reservedCount: number;
  createdAt: string;
  /** Admin visibility toggle — hidden tiers are never shown/purchasable. */
  isVisible: boolean;
  /** Maximum tickets a buyer may purchase in one order for this tier. */
  maxPerOrder: number;
  /** Order used by dynamic release (and by admin tier ordering). */
  releaseOrder: number;
  /**
   * Live seats left from public.get_event_availability() — counts confirmed
   * registrations (× quantity) plus unexpired pending holds. Falls back to
   * capacity − reserved_count when the availability RPC isn't installed yet.
   */
  spotsLeft: number;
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
  ticket_release_mode?: string | null;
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
  is_visible?: boolean | null;
  max_per_order?: number | null;
  release_order?: number | null;
  created_at?: string | null;
}

function isMissingTicketSchemaError(
  error: { code?: string | null; message?: string | null } | null,
): boolean {
  if (!error) return false;
  if (error.code === "42703" || error.code === "PGRST204") return true;
  const message = (error.message ?? "").toLowerCase();
  return (
    message.includes("ticket_release_mode") ||
    message.includes("is_visible") ||
    message.includes("max_per_order") ||
    message.includes("release_order") ||
    message.includes("quantity")
  );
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
    ticketReleaseMode:
      row.ticket_release_mode === "dynamic" ? "dynamic" : "standard",
  };
}

function mapTierRow(
  row: DbTicketTierRow,
  fallbackReleaseOrder = 0,
): DbTicketTier {
  const reserved = row.reserved_count ?? 0;
  const rawMaxPerOrder = Number(row.max_per_order);
  const maxPerOrder =
    Number.isFinite(rawMaxPerOrder) && rawMaxPerOrder >= 1
      ? Math.floor(rawMaxPerOrder)
      : 5;
  const rawReleaseOrder = Number(row.release_order);
  const releaseOrder = Number.isFinite(rawReleaseOrder)
    ? Math.floor(rawReleaseOrder)
    : fallbackReleaseOrder;
  return {
    id: row.id,
    eventId: row.event_id,
    name: row.ticket_name,
    description: row.ticket_description,
    capacity: row.ticket_cap,
    price: row.ticket_price,
    reservedCount: reserved,
    createdAt: row.created_at ?? "",
    isVisible: row.is_visible ?? true,
    maxPerOrder,
    releaseOrder,
    spotsLeft: Math.max(0, (row.ticket_cap ?? 0) - reserved),
  };
}

/** Shared tier ordering: release order, then price, creation time, id. */
export function compareTicketTierOrder(
  a: DbTicketTier,
  b: DbTicketTier,
): number {
  return (
    a.releaseOrder - b.releaseOrder ||
    a.price - b.price ||
    a.createdAt.localeCompare(b.createdAt) ||
    a.id.localeCompare(b.id)
  );
}

/**
 * Every public event, newest → oldest (event_date descending, then start time).
 *
 * `event_status` is filtered explicitly so a signed-in admin (whose RLS lets
 * them read drafts) still only sees published-family events on the public page.
 */
async function loadPublicEvents(): Promise<DbEvent[]> {
  "use cache";
  // /events is prerendered into static HTML (served from the CDN/ISR cache),
  // then refreshed in the background every minute. The "minutes" profile
  // stays above Next's prerender thresholds (stale/expire >= 5 min), so the
  // list is part of the static HTML instead of a request-time dynamic hole.
  // Admin create/edit/delete busts it immediately via
  // revalidateTag("events-list", { expire: 0 }).
  cacheLife("minutes");
  cacheTag("events-list");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_BASE_COLUMNS)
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

export const getPublicEvents = cache((): Promise<DbEvent[]> =>
  loadPublicEvents(),
);

/**
 * All public event slugs — used by generateStaticParams so every existing
 * event page is prerendered at build time (and served from the CDN).
 */
async function loadPublicEventSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("events-list");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("events")
    .select("event_slug")
    .in("event_status", [...PUBLIC_EVENT_STATUSES]);

  if (error) {
    console.error(`[events] Could not load event slugs: ${error.message}`);
    return [];
  }

  return ((data ?? []) as Array<{ event_slug: string | null }>)
    .map((row) => row.event_slug)
    .filter((slug): slug is string => Boolean(slug && slug.length > 0));
}

export const getAllPublicEventSlugs = cache((): Promise<string[]> =>
  loadPublicEventSlugs(),
);

/**
 * Cached server clock used to classify events as upcoming/past while the
 * /events and /events/[slug] pages are prerendered. A `"use cache"` scope is
 * Next's supported way to capture a time value into a static page; using the
 * prerenderable "minutes" profile keeps it in the static HTML (a shorter
 * lifetime would turn it back into a request-time dynamic hole).
 */
async function loadEventClockMs(): Promise<number> {
  "use cache";
  cacheLife("minutes");
  return Date.now();
}

export const getEventClockMs = cache((): Promise<number> =>
  loadEventClockMs(),
);

interface PublicEventRpcTierRow extends DbTicketTierRow {
  spots_left?: number | string | null;
}

interface PublicEventRpcPayload {
  event?: DbEventRow | null;
  tiers?: PublicEventRpcTierRow[] | null;
}

/**
 * One public event by slug plus its ticket tiers (empty when none/RLS hidden).
 *
 * Speed layers:
 *  1. `get_public_event_page` RPC returns event + tiers + live spots in ONE
 *     Supabase round trip (falls back to 2 calls until that migration is run).
 *  2. `"use cache"` + `cacheLife` serves hot requests from Next's cache, so
 *     repeat views/prefetches skip the database entirely.
 *  3. Tagged `event-pages`; invalidated with revalidateTag(..., { expire: 0 })
 *     from purchase routes + /api/revalidate-event after admin changes.
 *
 * Wrapped in React `cache()` too so generateMetadata() and the page component
 * share a single call inside the same request.
 */
async function loadPublicEventBySlug(
  slug: string,
): Promise<{ event: DbEvent; tiers: DbTicketTier[] } | null> {
  "use cache";
  // Rendered into the prerendered event page (served from the CDN/ISR cache)
  // and refreshed in the background every minute. The "minutes" profile is
  // above Next's prerender thresholds (stale/expire >= 5 min), so the page
  // content is static HTML rather than a request-time dynamic hole.
  // Invalidated immediately per event via revalidateTag("event-id:<uuid>")
  // after purchases, or globally after admin edits ("event-pages").
  cacheLife("minutes");
  cacheTag("event-pages", `event:${slug}`);

  const supabase = createPublicClient();

  // Preferred: one round trip for event + tiers + live availability.
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "get_public_event_page",
    { p_slug: slug },
  );

  if (!rpcError) {
    const raw = Array.isArray(rpcData) ? rpcData[0] : rpcData;
    const payload = raw as PublicEventRpcPayload | null;
    if (!payload?.event) return null;

    const event = mapEventRow(payload.event);
    cacheTag(`event-id:${event.id}`);
    const tiers = (payload.tiers ?? [])
      .map((row, index) => ({
        ...mapTierRow(row, index),
        spotsLeft: Math.max(0, Number(row.spots_left ?? 0) || 0),
      }))
      .sort(compareTicketTierOrder);
    return { event, tiers };
  }

  const missingRpc =
    rpcError.code === "PGRST202" ||
    rpcError.message.includes("Could not find the function");

  if (!missingRpc) {
    console.warn(
      `[events] get_public_event_page failed, using fallback queries: ${rpcError.message}`,
    );
  }

  // Fallback (new RPC not applied yet): embedded event+tiers, then RPC.
  // If the dynamic-release columns aren't installed yet, retry with the
  // legacy column set so the public page keeps working until the SQL runs.
  const fetchDetail = async (columns: string) =>
    supabase
      .from("events")
      .select(columns)
      .eq("event_slug", slug)
      .in("event_status", [...PUBLIC_EVENT_STATUSES])
      .limit(1);

  let detailResult = await fetchDetail(PUBLIC_EVENT_DETAIL_COLUMNS);
  if (detailResult.error && isMissingTicketSchemaError(detailResult.error)) {
    detailResult = await fetchDetail(PUBLIC_EVENT_DETAIL_BASE_COLUMNS);
  }

  const { data, error } = detailResult;
  if (error) {
    console.error(`[events] Could not load event "${slug}": ${error.message}`);
    return null;
  }

  type DbEventDetailRow = DbEventRow & {
    ticket_tiers?: DbTicketTierRow[] | null;
  };

  const row = ((data ?? []) as unknown as DbEventDetailRow[])[0];
  if (!row) return null;

  const event = mapEventRow(row);
  cacheTag(`event-id:${event.id}`);
  const tiers = [...(row.ticket_tiers ?? [])]
    .map((tierRow, index) => mapTierRow(tierRow, index))
    .sort(compareTicketTierOrder);
  if (tiers.length === 0) return { event, tiers };

  const { data: availability, error: availabilityError } = await supabase.rpc(
    "get_event_availability",
    { p_event_id: event.id },
  );

  if (availabilityError) {
    console.warn(
      `[events] get_event_availability unavailable, using reserved_count fallback: ${availabilityError.message}`,
    );
    return { event, tiers };
  }

  const spotsByTicket = new Map<string, number>();
  for (const item of (availability ?? []) as Array<{
    ticket_id: string;
    spots_left: number | string;
  }>) {
    spotsByTicket.set(
      item.ticket_id,
      Math.max(0, Number(item.spots_left) || 0),
    );
  }

  return {
    event,
    tiers: tiers.map((tier) =>
      spotsByTicket.has(tier.id)
        ? { ...tier, spotsLeft: spotsByTicket.get(tier.id) ?? tier.spotsLeft }
        : tier,
    ),
  };
}

export const getPublicEventBySlug = cache(
  (slug: string): Promise<{ event: DbEvent; tiers: DbTicketTier[] } | null> =>
    loadPublicEventBySlug(slug),
);

/**
 * Admin edit page data source: reads an event by id regardless of status (the
 * dashboard layout + page have already verified `public.admins`, and RLS lets
 * admins read every row anyway).
 */
export async function getAdminEventById(
  id: string,
): Promise<{ event: DbEvent; tiers: DbTicketTier[] } | null> {
  // Admin-only read (dashboard edit page); io() keeps the cookie-bound client
  // and its auth Date.now() checks out of any prerender pass.
  await io();
  const supabase = createClient(await cookies());

  const fetchEvent = async (columns: string) =>
    supabase.from("events").select(columns).eq("id", id).limit(1);

  let eventResult = await fetchEvent(EVENT_COLUMNS);
  if (eventResult.error && isMissingTicketSchemaError(eventResult.error)) {
    eventResult = await fetchEvent(EVENT_BASE_COLUMNS);
  }
  const { data, error } = eventResult;

  if (error) {
    console.error(`[events] Could not load event ${id}: ${error.message}`);
    return null;
  }

  const row = ((data ?? []) as unknown as DbEventRow[])[0];
  if (!row) return null;

  const event = mapEventRow(row);

  const fetchTiers = async (columns: string) =>
    supabase
      .from("ticket_tiers")
      .select(columns)
      .eq("event_id", event.id)
      .order("ticket_price", { ascending: true })
      .order("created_at", { ascending: true });

  let tierResult = await fetchTiers(TIER_COLUMNS);
  if (tierResult.error && isMissingTicketSchemaError(tierResult.error)) {
    tierResult = await fetchTiers(TIER_BASE_COLUMNS);
  }
  const { data: tierData, error: tierError } = tierResult;

  if (tierError) {
    console.error(
      `[events] Could not load ticket tiers for event ${id}: ${tierError.message}`,
    );
  }

  const tiers = ((tierData ?? []) as unknown as DbTicketTierRow[])
    .map((tierRow, index) => mapTierRow(tierRow, index))
    .sort(compareTicketTierOrder);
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

interface EventTiming {
  date: string;
  startTime: string | null;
  endTime: string | null;
  status?: string | null;
}

/**
 * Epoch milliseconds when the event ends in Pune (Asia/Kolkata, UTC+05:30).
 * Uses event_end_time; falls back to event_start_time when no end time is set,
 * and to 23:59:59 when neither time exists (so a date-only event stays upcoming
 * for the whole day).
 */
export function eventEndsAtMs(event: EventTiming): number | null {
  if (!event.date) return null;
  const time = event.endTime ?? event.startTime ?? "23:59:59";
  const endsAt = Date.parse(`${event.date}T${time}+05:30`);
  return Number.isNaN(endsAt) ? null : endsAt;
}

/**
 * An event is "past" once the current instant is past its end time in Pune.
 * `status === "completed"` is also treated as past immediately.
 */
export function isEventPast(event: EventTiming, nowMs: number): boolean {
  if (event.status === "completed") return true;
  const endsAt = eventEndsAtMs(event);
  if (endsAt === null) return false;
  return nowMs > endsAt;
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
