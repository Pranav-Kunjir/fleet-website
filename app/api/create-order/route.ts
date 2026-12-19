import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import Razorpay from "razorpay";
import { createAdminClient } from "@/utils/supabase/admin";

interface CreateOrderBody {
  /** When present, the amount + receipt are derived from the held registration. */
  registration_id?: string;
  /** Generic contract (paise) used when no registration_id is supplied. */
  amount?: number | string;
  currency?: string;
  receipt?: string;
}

interface RegistrationRow {
  id: string;
  event_id: string | null;
  ticket_id: string | null;
  status: string | null;
  hold_expires_at: string | null;
  razorpay_order_id: string | null;
  quantity?: number | null;
}

function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
}

function razorpayErrorResponse(error: unknown) {
  const err = error as {
    statusCode?: number;
    status?: number;
    message?: string;
    error?: { description?: string; reason?: string; code?: string };
  } | null;

  const statusCode = err?.statusCode ?? err?.status;
  const description =
    err?.error?.description ||
    err?.message ||
    "Could not create the payment order with Razorpay.";

  if (statusCode === 401) {
    return NextResponse.json(
      {
        error:
          "Razorpay authentication failed. Check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
      },
      { status: 401 },
    );
  }

  console.error("[create-order] Razorpay error:", description);
  return NextResponse.json({ error: description }, { status: 500 });
}

export async function POST(request: Request) {
  const credentials = getRazorpayCredentials();
  if (!credentials) {
    return NextResponse.json(
      {
        error:
          "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
      },
      { status: 500 },
    );
  }

  let body: CreateOrderBody;
  try {
    body = (await request.json()) as CreateOrderBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const razorpay = new Razorpay({
    key_id: credentials.keyId,
    key_secret: credentials.keySecret,
  });

  const registrationId =
    typeof body.registration_id === "string" ? body.registration_id.trim() : "";

  if (registrationId) {
    return createOrderForRegistration(razorpay, registrationId);
  }

  // ---- Generic contract: { amount (paise), currency, receipt } -------------
  const amount =
    typeof body.amount === "string" ? Number(body.amount) : body.amount;
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 100) {
    return NextResponse.json(
      { error: "amount must be an integer in paise and at least 100." },
      { status: 400 },
    );
  }

  const currency =
    typeof body.currency === "string" && body.currency.trim()
      ? body.currency.trim().toUpperCase()
      : "INR";
  if (!/^[A-Z]{3}$/.test(currency)) {
    return NextResponse.json(
      { error: "currency must be a 3-letter ISO code, e.g. INR." },
      { status: 400 },
    );
  }

  const receipt = (
    typeof body.receipt === "string" && body.receipt.trim()
      ? body.receipt.trim()
      : `rcpt_${Date.now().toString(36)}`
  ).slice(0, 40);

  try {
    const order = await razorpay.orders.create({ amount, currency, receipt });
    return NextResponse.json({
      order_id: order.id,
      amount: Number(order.amount),
      currency: order.currency ?? currency,
    });
  } catch (error) {
    return razorpayErrorResponse(error);
  }
}

/**
 * Ticket checkout path: derives the amount from the held registration's ticket
 * tier in the database (never trusts a browser-supplied amount), reuses an
 * existing unpaid order when retrying, and stores the order id on the
 * registration row.
 */
async function createOrderForRegistration(
  razorpay: Razorpay,
  registrationId: string,
) {
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          "Ticket payments are not configured on the server: add SUPABASE_SECRET_KEY to .env.local.",
      },
      { status: 500 },
    );
  }

  type LegacyRegistrationRow = Omit<RegistrationRow, "quantity">;
  const registrationResult = await admin
    .from("registration")
    .select(
      "id, event_id, ticket_id, status, hold_expires_at, razorpay_order_id, quantity",
    )
    .eq("id", registrationId)
    .maybeSingle<RegistrationRow>();

  let registration = registrationResult.data;
  let regError = registrationResult.error;

  // Keep working if the quantity column migration hasn't been run yet.
  if (
    regError &&
    (regError.code === "42703" ||
      regError.message.toLowerCase().includes("quantity"))
  ) {
    const legacyResult = await admin
      .from("registration")
      .select(
        "id, event_id, ticket_id, status, hold_expires_at, razorpay_order_id",
      )
      .eq("id", registrationId)
      .maybeSingle<LegacyRegistrationRow>();
    regError = legacyResult.error;
    registration = legacyResult.data
      ? { ...legacyResult.data, quantity: 1 }
      : null;
  }

  if (regError) {
    console.error("[create-order] registration lookup failed:", regError.message);
    return NextResponse.json(
      { error: "Could not load the ticket reservation." },
      { status: 500 },
    );
  }
  if (!registration) {
    return NextResponse.json(
      { error: "Ticket reservation not found." },
      { status: 404 },
    );
  }
  if (registration.status === "confirmed") {
    return NextResponse.json(
      { error: "This ticket is already confirmed and paid." },
      { status: 409 },
    );
  }
  if (registration.status !== "pending") {
    return NextResponse.json(
      {
        error:
          "This reservation is no longer awaiting payment. Please reserve the ticket again.",
      },
      { status: 409 },
    );
  }
  if (
    registration.hold_expires_at &&
    Date.parse(registration.hold_expires_at) <= Date.now()
  ) {
    // Best-effort sweep so the lapsed hold stops blocking the seat.
    await admin
      .from("registration")
      .update({ status: "expired" })
      .eq("id", registration.id)
      .eq("status", "pending");
    return NextResponse.json(
      { error: "Your ticket hold has expired. Please reserve the ticket again." },
      { status: 409 },
    );
  }
  if (!registration.ticket_id || !registration.event_id) {
    return NextResponse.json(
      { error: "This reservation is missing its event or ticket tier." },
      { status: 400 },
    );
  }

  // This hold already changed the seat count on the public event page - drop
  // just this event's cached page so fresh spots show for everyone.
  revalidateTag(`event-id:${registration.event_id}`, { expire: 0 });

  const { data: tier, error: tierError } = await admin
    .from("ticket_tiers")
    .select("id, ticket_name, ticket_price, event_id")
    .eq("id", registration.ticket_id)
    .maybeSingle<{
      id: string;
      ticket_name: string;
      ticket_price: number;
      event_id: string;
    }>();

  if (tierError) {
    console.error("[create-order] ticket tier lookup failed:", tierError.message);
    return NextResponse.json(
      { error: "Could not load the ticket tier for this reservation." },
      { status: 500 },
    );
  }
  if (!tier || tier.event_id !== registration.event_id) {
    return NextResponse.json(
      { error: "The ticket tier for this reservation could not be found." },
      { status: 400 },
    );
  }

  const { data: eventRow, error: eventError } = await admin
    .from("events")
    .select("id, event_name, event_status")
    .eq("id", registration.event_id)
    .maybeSingle<{
      id: string;
      event_name: string;
      event_status: string | null;
    }>();

  if (eventError) {
    console.error("[create-order] event lookup failed:", eventError.message);
    return NextResponse.json(
      { error: "Could not load the event for this reservation." },
      { status: 500 },
    );
  }
  if (!eventRow) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }
  if (eventRow.event_status !== "published") {
    return NextResponse.json(
      { error: "Ticket sales for this event are closed." },
      { status: 409 },
    );
  }

  const quantity = Math.max(
    1,
    Math.floor(Number(registration.quantity ?? 1) || 1),
  );
  const amount = Math.round(Number(tier.ticket_price) * quantity * 100);
  if (!Number.isFinite(amount) || amount < 100) {
    return NextResponse.json(
      { error: "This ticket does not need an online payment." },
      { status: 400 },
    );
  }

  // Retry after a dismissed/failed checkout: reuse the existing unpaid order.
  if (registration.razorpay_order_id) {
    try {
      const existing = await razorpay.orders.fetch(
        registration.razorpay_order_id,
      );
      if (existing?.id) {
        return NextResponse.json({
          order_id: existing.id,
          amount: Number(existing.amount),
          currency: existing.currency ?? "INR",
        });
      }
    } catch {
      // Order not fetchable — fall through and create a fresh one.
    }
  }

  try {
    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: `reg_${registration.id.replace(/-/g, "").slice(0, 24)}_${Date.now().toString(36).slice(-6)}`.slice(
        0,
        40,
      ),
      notes: {
        registration_id: registration.id,
        event_id: registration.event_id,
        ticket_id: registration.ticket_id,
        ticket_name: tier.ticket_name,
        quantity: String(quantity),
      },
    });

    const { error: attachError } = await admin
      .from("registration")
      .update({ razorpay_order_id: order.id })
      .eq("id", registration.id);

    if (attachError) {
      console.error(
        "[create-order] could not store order id:",
        attachError.message,
      );
      return NextResponse.json(
        {
          error:
            "The payment order was created but could not be linked to your reservation. Please try again.",
        },
        { status: 500 },
      );
    }

    return NextResponse.json({
      order_id: order.id,
      amount: Number(order.amount),
      currency: order.currency ?? "INR",
    });
  } catch (error) {
    return razorpayErrorResponse(error);
  }
}
