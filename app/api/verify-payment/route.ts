import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createAdminClient } from "@/utils/supabase/admin";
import { sendTicketConfirmationEmail } from "@/app/lib/ticket-email";

interface VerifyPaymentBody {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

interface RegistrationRow {
  id: string;
  event_id: string | null;
  status: string | null;
  razorpay_payment_id: string | null;
  qr_token: string | null;
}

/**
 * Verifies a Razorpay payment signature:
 *   expected = HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, KEY_SECRET)
 * Returns success only when it matches, and only then marks the matching
 * public.registration row as confirmed.
 */
export async function POST(request: Request) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Razorpay is not configured. Set RAZORPAY_KEY_SECRET in the server environment.",
      },
      { status: 500 },
    );
  }

  let body: VerifyPaymentBody;
  try {
    body = (await request.json()) as VerifyPaymentBody;
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const orderId =
    typeof body?.razorpay_order_id === "string"
      ? body.razorpay_order_id.trim()
      : "";
  const paymentId =
    typeof body?.razorpay_payment_id === "string"
      ? body.razorpay_payment_id.trim()
      : "";
  const signature =
    typeof body?.razorpay_signature === "string"
      ? body.razorpay_signature.trim()
      : "";

  if (!orderId || !paymentId || !signature) {
    return NextResponse.json(
      {
        success: false,
        error:
          "razorpay_order_id, razorpay_payment_id and razorpay_signature are required.",
      },
      { status: 400 },
    );
  }

  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const provided = Buffer.from(signature.toLowerCase(), "utf8");
  const expected = Buffer.from(expectedSignature, "utf8");
  const signatureValid =
    provided.length === expected.length &&
    crypto.timingSafeEqual(provided, expected);

  if (!signatureValid) {
    // Never mark anything as paid when the signature doesn't match.
    return NextResponse.json(
      { success: false, error: "Payment signature verification failed." },
      { status: 400 },
    );
  }

  // Signature is valid from here on.
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        success: false,
        error:
          "Payment was verified, but the booking could not be confirmed because SUPABASE_SECRET_KEY is missing on the server. Add it to .env.local and re-verify, or contact support with payment id " +
          paymentId +
          ".",
      },
      { status: 500 },
    );
  }

  try {
    const { data: registrations, error: findError } = await admin
      .from("registration")
      .select("id, event_id, status, razorpay_payment_id, qr_token")
      .eq("razorpay_order_id", orderId)
      .limit(1);

    if (findError) {
      console.error(
        "[verify-payment] registration lookup failed:",
        findError.message,
      );
      return NextResponse.json(
        {
          success: false,
          error:
            "Payment was verified but the booking could not be loaded. Contact support with payment id " +
            paymentId +
            ".",
        },
        { status: 500 },
      );
    }

    const registration = ((registrations ?? []) as RegistrationRow[])[0];

    // Signature is valid but no booking row references this order (e.g. an
    // order created through the generic amount/receipt contract). Nothing to
    // mark as paid — report the verification result on its own.
    if (!registration) {
      return NextResponse.json({
        success: true,
        verified: true,
        registration: null,
      });
    }

    if (registration.status !== "confirmed") {
      const { error: updateError } = await admin
        .from("registration")
        .update({
          status: "confirmed",
          razorpay_payment_id: paymentId,
          hold_expires_at: null,
        })
        .eq("id", registration.id);

      if (updateError) {
        console.error(
          "[verify-payment] could not confirm registration:",
          updateError.message,
        );
        return NextResponse.json(
          {
            success: false,
            error:
              "Payment was verified but the booking could not be confirmed. Contact support with payment id " +
              paymentId +
              ".",
          },
          { status: 500 },
        );
      }
    }

    // Payment is confirmed - email the attendee their ticket. Idempotent per
    // registration, and an email failure never fails the payment verification.
    // Drop the cached event page so seats/status are fresh for the next visitor.
    if (registration.event_id) {
      revalidateTag(`event-id:${registration.event_id}`, { expire: 0 });
    } else {
      revalidateTag("event-pages", { expire: 0 });
    }
    const email = await sendTicketConfirmationEmail(registration.id);

    return NextResponse.json({
      success: true,
      verified: true,
      registration: {
        id: registration.id,
        status: "confirmed",
        payment_id: paymentId,
        qr_token: registration.qr_token,
      },
      email: { sent: email.sent, id: email.id ?? null },
    });
  } catch (error) {
    console.error("[verify-payment] unexpected error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          "Payment was verified but the booking could not be confirmed due to a server error.",
      },
      { status: 500 },
    );
  }
}
