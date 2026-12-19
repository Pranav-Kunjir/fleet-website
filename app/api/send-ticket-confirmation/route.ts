import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { sendTicketConfirmationEmail } from "@/app/lib/ticket-email";

interface SendTicketConfirmationBody {
  registration_id?: string;
}

/**
 * Sends the ticket confirmation email for an already-confirmed registration.
 * Used for free tickets, which `reserve_ticket` confirms immediately without
 * going through /api/verify-payment. Paid tickets are emailed directly by
 * /api/verify-payment after the Razorpay signature checks out.
 *
 * Sending is idempotent per registration (Resend idempotency key), so calling
 * this twice doesn't produce duplicate emails.
 */
export async function POST(request: Request) {
  let body: SendTicketConfirmationBody;
  try {
    body = (await request.json()) as SendTicketConfirmationBody;
  } catch {
    return NextResponse.json(
      { sent: false, error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const registrationId =
    typeof body?.registration_id === "string"
      ? body.registration_id.trim()
      : "";

  if (!registrationId) {
    return NextResponse.json(
      { sent: false, error: "registration_id is required." },
      { status: 400 },
    );
  }

  // Free tickets are confirmed the moment reserve_ticket inserts them (no
  // verify-payment call), so bust the cached event page/list immediately —
  // before the slower email round trip, keeping dynamic release moving.
  revalidateTag("event-pages", { expire: 0 });

  const result = await sendTicketConfirmationEmail(registrationId);

  if (result.sent) {
    return NextResponse.json({ sent: true, id: result.id ?? null });
  }

  const message = result.error ?? "Could not send the confirmation email.";
  const status = /not found/i.test(message)
    ? 404
    : /not confirmed|no confirmation email sent|no attendee email|missing its event/i.test(
          message,
        )
      ? 409
      : /not configured/i.test(message)
        ? 500
        : 502;

  return NextResponse.json({ sent: false, error: message }, { status });
}
