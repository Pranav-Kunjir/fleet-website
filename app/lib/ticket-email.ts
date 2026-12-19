import { Resend } from "resend";
import { createAdminClient } from "@/utils/supabase/admin";
import {
  formatEventDate,
  formatEventTimeRange,
} from "@/app/lib/db-events";
import { SITE_URL } from "@/app/lib/site";

/** Sender on the verified fleetpune.in domain in Resend. */
const DEFAULT_FROM = "Fleet Pune <tickets@fleetpune.in>";

export interface TicketEmailResult {
  sent: boolean;
  id?: string;
  error?: string;
}

interface RegistrationRow {
  id: string;
  event_id: string | null;
  ticket_id: string | null;
  attendee_name: string | null;
  attendee_email: string | null;
  status: string | null;
  qr_token: string | null;
  razorpay_payment_id: string | null;
  quantity?: number | null;
}

interface EventRow {
  id: string;
  event_name: string | null;
  event_slug: string | null;
  event_date: string | null;
  event_start_time: string | null;
  event_end_time: string | null;
  event_location_name: string | null;
  event_map_url: string | null;
}

interface TierRow {
  id: string;
  ticket_name: string | null;
  ticket_price: number | null;
}

export interface TicketEmailInput {
  attendeeName: string;
  eventName: string;
  eventDateDisplay: string;
  eventTimeDisplay: string;
  locationName: string | null;
  mapUrl: string | null;
  tierName: string;
  /** Price per ticket in INR. */
  price: number;
  /** Number of tickets in this booking (defaults to 1). */
  quantity?: number;
  registrationId: string;
  eventUrl: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Only allow http(s) URLs from DB-entered CMS fields inside the email. */
function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

function formatPriceInr(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return "Free";
  return `₹${price.toLocaleString("en-IN")}`;
}

function detailRow(label: string, valueHtml: string): string {
  return `<tr>
    <td style="padding:11px 16px;border-bottom:1px solid #241f30;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#8b8598;width:36%;vertical-align:top;">${label}</td>
    <td style="padding:11px 16px;border-bottom:1px solid #241f30;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#F5F3EF;font-weight:700;vertical-align:top;word-break:break-word;">${valueHtml}</td>
  </tr>`;
}

/**
 * Branded HTML + plain-text ticket confirmation. No external images or fonts,
 * inline styles only so it renders consistently in Gmail/Outlook/Apple Mail.
 */
export function buildTicketConfirmationEmail(input: TicketEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const eventName = escapeHtml(input.eventName);
  const attendeeName = escapeHtml(input.attendeeName);
  const tierName = escapeHtml(input.tierName);
  const dateDisplay = escapeHtml(input.eventDateDisplay);
  const timeDisplay = escapeHtml(input.eventTimeDisplay);
  const location = escapeHtml(input.locationName ?? "Pune");
  const quantity = Math.max(1, Math.floor(Number(input.quantity) || 1));
  const totalPrice = Math.max(0, Number(input.price) || 0) * quantity;
  const priceDisplay = escapeHtml(formatPriceInr(totalPrice));
  const isGroup = quantity > 1;
  const bookingId = escapeHtml(input.registrationId);
  const eventUrl = escapeHtml(input.eventUrl);
  const mapUrl = safeHttpUrl(input.mapUrl);
  const mapLinkHtml = mapUrl
    ? ` · <a href="${escapeHtml(mapUrl)}" style="color:#FF4438;text-decoration:none;">Map</a>`
    : "";

  const subject = `${isGroup ? "Your tickets are" : "Your ticket is"} confirmed — ${input.eventName}`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0d0a12;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0d0a12;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#15121d;border:1px solid #2a2438;border-radius:14px;">
          <tr>
            <td style="padding:22px 28px;border-bottom:1px solid #2a2438;">
              <span style="font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:800;letter-spacing:2px;color:#FF4438;text-transform:uppercase;">Fleet Pune</span>
              <span style="float:right;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;letter-spacing:1.5px;color:#8b8598;text-transform:uppercase;">Booking confirmed</span>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 28px 10px;">
              <p style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:1.2;color:#FF4438;">You&apos;re in!</p>
              <h1 style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:26px;line-height:1.15;font-weight:900;letter-spacing:-0.5px;color:#F5F3EF;text-transform:uppercase;">${eventName}</h1>
              <p style="margin:0 0 24px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#c9c4d4;">Hi ${attendeeName}, your ${isGroup ? `${quantity} tickets are` : "ticket is"} confirmed and your ${isGroup ? "spots are" : "spot is"} locked in. Show this booking ID at the venue — see you there!</p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 28px 6px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0f0c15;border:1px solid #2a2438;border-radius:10px;border-collapse:separate;">
                ${detailRow("Ticket", tierName)}
                ${isGroup ? detailRow("Quantity", `${quantity} tickets`) : ""}
                ${detailRow("Date", dateDisplay)}
                ${detailRow("Time", timeDisplay)}
                ${detailRow("Venue", `${location}${mapLinkHtml}`)}
                ${detailRow("Attendee", attendeeName)}
                ${detailRow("Amount", priceDisplay)}
                ${detailRow("Booking ID", `<span style="font-family:'Courier New',Courier,monospace;font-size:12px;font-weight:400;color:#c9c4d4;word-break:break-all;">${bookingId}</span>`)}
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px 28px;">
              <a href="${eventUrl}" style="display:inline-block;background-color:#FF4438;color:#ffffff;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;padding:13px 22px;border-radius:4px;">View event page &rarr;</a>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px 24px;border-top:1px solid #2a2438;">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#8b8598;">You&apos;re receiving this email because you booked ${isGroup ? "tickets" : "a ticket"} for this Fleet Pune event. See upcoming runs, matches and meetups at <a href="${SITE_URL}" style="color:#FF4438;text-decoration:none;">fleetpune.in</a>.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    "FLEET PUNE — BOOKING CONFIRMED",
    "",
    `Hi ${input.attendeeName}, your ${isGroup ? `${quantity} tickets are` : "ticket is"} confirmed and your ${isGroup ? "spots are" : "spot is"} locked in.`,
    "",
    `Event: ${input.eventName}`,
    `Ticket: ${input.tierName}`,
    ...(isGroup ? [`Quantity: ${quantity}`] : []),
    `Date: ${input.eventDateDisplay}`,
    `Time: ${input.eventTimeDisplay}`,
    `Venue: ${input.locationName ?? "Pune"}${mapUrl ? ` (${mapUrl})` : ""}`,
    `Attendee: ${input.attendeeName}`,
    `Amount: ${formatPriceInr(totalPrice)}`,
    `Booking ID: ${input.registrationId}`,
    "",
    `View the event page: ${input.eventUrl}`,
    "",
    `You're receiving this email because you booked ${isGroup ? "tickets" : "a ticket"} for this Fleet Pune event.`,
    `Upcoming events: ${SITE_URL}/events`,
  ].join("\n");

  return { subject, html, text };
}

/**
 * Sends the ticket confirmation email for a confirmed `public.registration`
 * row. Uses an idempotency key per registration so retries / repeated verify
 * calls never email the buyer twice.
 *
 * Never throws — returns `{ sent: false, error }` so callers can keep the
 * payment confirmation successful even if email delivery has a hiccup.
 */
export async function sendTicketConfirmationEmail(
  registrationId: string,
): Promise<TicketEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, error: "RESEND_API_KEY is not configured." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return { sent: false, error: "SUPABASE_SECRET_KEY is not configured." };
  }

  try {
    let registration: RegistrationRow | null = null;
    let registrationError: { code?: string; message: string } | null = null;

    const primary = await admin
      .from("registration")
      .select(
        "id, event_id, ticket_id, attendee_name, attendee_email, status, qr_token, razorpay_payment_id, quantity",
      )
      .eq("id", registrationId)
      .maybeSingle<RegistrationRow>();

    if (
      primary.error &&
      (primary.error.code === "42703" ||
        primary.error.message.toLowerCase().includes("quantity"))
    ) {
      // Legacy fallback if the quantity migration hasn't been run yet.
      const legacy = await admin
        .from("registration")
        .select(
          "id, event_id, ticket_id, attendee_name, attendee_email, status, qr_token, razorpay_payment_id",
        )
        .eq("id", registrationId)
        .maybeSingle<Omit<RegistrationRow, "quantity">>();
      registration = legacy.data ? { ...legacy.data, quantity: 1 } : null;
      registrationError = legacy.error
        ? { code: legacy.error.code, message: legacy.error.message }
        : null;
    } else if (primary.error) {
      registrationError = {
        code: primary.error.code,
        message: primary.error.message,
      };
    } else {
      registration = primary.data;
    }

    if (registrationError) {
      console.error(
        `[email] Registration lookup failed for ${registrationId}: ${registrationError.message}`,
      );
      return { sent: false, error: "Could not load the registration." };
    }
    if (!registration) {
      return { sent: false, error: "Registration not found." };
    }
    if (registration.status !== "confirmed") {
      return {
        sent: false,
        error: `Registration is ${registration.status ?? "not confirmed"} — no confirmation email sent.`,
      };
    }

    const recipient = registration.attendee_email?.trim().toLowerCase();
    if (!recipient) {
      return { sent: false, error: "Registration has no attendee email." };
    }
    if (!registration.event_id) {
      return { sent: false, error: "Registration is missing its event." };
    }

    const { data: event, error: eventError } = await admin
      .from("events")
      .select(
        "id, event_name, event_slug, event_date, event_start_time, event_end_time, event_location_name, event_map_url",
      )
      .eq("id", registration.event_id)
      .maybeSingle<EventRow>();

    if (eventError || !event) {
      console.error(
        `[email] Event lookup failed for registration ${registrationId}: ${eventError?.message ?? "not found"}`,
      );
      return { sent: false, error: "Could not load the event for this booking." };
    }

    let tier: TierRow | null = null;
    if (registration.ticket_id) {
      const { data: tierData } = await admin
        .from("ticket_tiers")
        .select("id, ticket_name, ticket_price")
        .eq("id", registration.ticket_id)
        .maybeSingle<TierRow>();
      tier = tierData ?? null;
    }

    const eventSlug = event.event_slug ?? "";
    const content = buildTicketConfirmationEmail({
      attendeeName: registration.attendee_name?.trim() || "Runner",
      eventName: event.event_name ?? "Fleet Pune event",
      eventDateDisplay: formatEventDate(event.event_date ?? ""),
      eventTimeDisplay: formatEventTimeRange(
        event.event_start_time,
        event.event_end_time,
      ),
      locationName: event.event_location_name,
      mapUrl: event.event_map_url,
      tierName: tier?.ticket_name ?? "Ticket",
      price: Number(tier?.ticket_price ?? 0),
      quantity: Math.max(
        1,
        Math.floor(Number(registration.quantity ?? 1) || 1),
      ),
      registrationId: registration.id,
      eventUrl: eventSlug
        ? `${SITE_URL}/events/${eventSlug}`
        : `${SITE_URL}/events`,
    });

    const resend = new Resend(apiKey);
    const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;

    const { data, error } = await resend.emails.send(
      {
        from,
        to: [recipient],
        subject: content.subject,
        html: content.html,
        text: content.text,
        tags: [
          { name: "category", value: "ticket_confirmation" },
          { name: "event_id", value: registration.event_id },
        ],
      },
      // Same key for every attempt on this booking → Resend dedupes for 24h.
      { idempotencyKey: `ticket-confirmation/${registration.id}` },
    );

    if (error) {
      console.error(
        `[email] Resend rejected ticket confirmation for ${registration.id}: ${error.message}`,
      );
      return { sent: false, error: error.message };
    }

    console.info(
      `[email] Ticket confirmation sent (${data.id}) to registration ${registration.id}`,
    );
    return { sent: true, id: data.id };
  } catch (error) {
    console.error(
      `[email] Unexpected error sending confirmation for ${registrationId}:`,
      error,
    );
    return {
      sent: false,
      error: "Unexpected error while sending the confirmation email.",
    };
  }
}
