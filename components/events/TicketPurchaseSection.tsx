"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Clock,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/* -------------------------------------------------------------------------- */
/* Razorpay Checkout script (loaded on demand from checkout.razorpay.com)      */
/* -------------------------------------------------------------------------- */

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    description?: string;
    reason?: string;
    code?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  close: () => void;
  on: (
    event: "payment.failed",
    handler: (response: RazorpayFailureResponse) => void,
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
let razorpayScriptPromise: Promise<boolean> | null = null;

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise<boolean>((resolve) => {
      const existing = document.querySelector<HTMLScriptElement>(
        `script[src="${RAZORPAY_SCRIPT_URL}"]`,
      );

      if (existing) {
        if (window.Razorpay) {
          resolve(true);
          return;
        }
        existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
        existing.addEventListener("error", () => {
          razorpayScriptPromise = null;
          resolve(false);
        });
        return;
      }

      const script = document.createElement("script");
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve(Boolean(window.Razorpay));
      script.onerror = () => {
        script.remove();
        razorpayScriptPromise = null;
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }

  return razorpayScriptPromise;
}

/* -------------------------------------------------------------------------- */
/* Types & helpers                                                             */
/* -------------------------------------------------------------------------- */

export interface TicketTierForPurchase {
  id: string;
  name: string;
  description: string | null;
  price: number;
  maxPerOrder: number;
  soldOut: boolean;
}

export interface TicketPurchaseEvent {
  id: string;
  slug: string;
  name: string;
}

interface TicketPurchaseSectionProps {
  event: TicketPurchaseEvent;
  tiers: TicketTierForPurchase[];
  /** True when dynamic release has visible tiers but all are sold out. */
  soldOut?: boolean;
  /** true only for a published, not-yet-ended event. */
  canPurchase: boolean;
}

interface ReserveTicketResult {
  registration_id: string;
  status: string;
  requires_payment: boolean;
  amount: number;
  currency: string;
  quantity?: number;
  hold_expires_at: string | null;
  ticket_name?: string;
  event_name?: string;
  event_slug?: string;
  qr_token?: string;
}

interface PendingHold {
  registrationId: string;
  holdExpiresAt: string | null;
  tierName: string;
  amountPaise: number;
  quantity: number;
}

interface SuccessInfo {
  kind: "free" | "paid";
  registrationId: string;
  tierName: string;
  amountPaise: number;
  quantity: number;
  attendeeName: string;
  attendeeEmail: string;
  emailSent: boolean;
}

interface AttendeeDetails {
  name: string;
  email: string;
  contact: string;
}

type Busy = null | "reserving" | "order" | "checkout" | "verifying";

function formatPrice(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return "Free";
  return `₹${price.toLocaleString("en-IN")}`;
}

function formatHoldTime(iso: string | null): string {
  if (!iso) return "a few minutes";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "a few minutes";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function describeReserveError(message: string, maxPerOrder: number): string {
  const raw = message || "";
  if (raw.includes("INVALID_QUANTITY")) {
    return `You can buy between 1 and ${maxPerOrder} ticket${maxPerOrder === 1 ? "" : "s"} of this tier at once.`;
  }
  if (
    raw.includes("TICKET_NOT_AVAILABLE") ||
    raw.includes("TIER_NOT_RELEASED")
  ) {
    return "This ticket tier isn't available right now — refresh the page for the latest tickets.";
  }
  if (raw.includes("INSUFFICIENT_TICKETS")) {
    return "There aren't enough tickets left in this tier for that quantity. Try a smaller quantity.";
  }
  if (raw.includes("TICKET_SOLD_OUT")) {
    return "Sorry, this ticket just sold out — someone else grabbed the last spot.";
  }
  if (raw.includes("EVENT_FULL")) return "Sorry, this event is now full.";
  if (raw.includes("EVENT_ENDED")) return "Ticket sales for this event have closed.";
  if (raw.includes("EVENT_NOT_ON_SALE")) {
    return "Tickets for this event are not on sale right now.";
  }
  if (raw.includes("INVALID_EMAIL")) return "Enter a valid email address.";
  if (raw.includes("INVALID_NUMBER")) {
    return "Enter a valid phone number (7–15 digits).";
  }
  if (raw.includes("INVALID_NAME")) return "Enter your full name.";
  if (raw.includes("TICKET_NOT_FOUND") || raw.includes("EVENT_NOT_FOUND")) {
    return "This ticket tier is no longer available.";
  }
  if (
    raw.toLowerCase().includes("could not find the function") ||
    raw.toLowerCase().includes("schema cache") ||
    raw.toLowerCase().includes("row-level security") ||
    raw.toLowerCase().includes("permission denied")
  ) {
    return "Ticket reservations aren't set up yet — run the latest Supabase SQL migration.";
  }
  return raw || "Could not reserve your ticket. Please try again.";
}

const fieldClass =
  "h-11 w-full rounded-none border border-white/10 bg-[#16131d] px-3 text-sm text-white shadow-none placeholder:text-white/25 transition-colors focus-visible:border-[#FF4438] focus-visible:ring-2 focus-visible:ring-[#FF4438]/25 disabled:opacity-50";

const labelClass =
  "text-[10.5px] font-bold uppercase tracking-[0.12em] text-white/55";

const primaryButtonClass =
  "h-11 w-full rounded-none bg-[#FF4438] px-4 text-[11px] font-extrabold uppercase tracking-[-0.01em] text-white shadow-none hover:bg-[#e63a2f] focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-60";

const errorBoxClass =
  "border border-[#FF4438]/40 bg-[#FF4438]/10 px-3 py-2.5 text-[12.5px] leading-relaxed text-[#ffc1ba]";

export default function TicketPurchaseSection({
  event,
  tiers,
  soldOut = false,
  canPurchase,
}: TicketPurchaseSectionProps) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [tier, setTier] = useState<TicketTierForPurchase | null>(null);
  const [quantityText, setQuantityText] = useState("1");
  const [attendeeName, setAttendeeName] = useState("");
  const [attendeeEmail, setAttendeeEmail] = useState("");
  const [attendeeNumber, setAttendeeNumber] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingHold | null>(null);
  const [success, setSuccess] = useState<SuccessInfo | null>(null);
  // Last Razorpay "payment.failed" description, surfaced once the buyer closes
  // the Razorpay modal (we keep our own dialog closed while it is on screen).
  const failureRef = useRef<string | null>(null);

  const maxQuantity = tier?.maxPerOrder ?? 1;
  const parsedQuantity = Number.parseInt(quantityText, 10);
  const quantity = Number.isFinite(parsedQuantity)
    ? Math.min(maxQuantity, Math.max(1, parsedQuantity))
    : 1;

  const openForTier = (selected: TicketTierForPurchase) => {
    if (busy) return;
    setTier(selected);
    setError(null);
    setSuccess(null);
    setPending(null);
    setBusy(null);
    setQuantityText("1");
    setAgreedToTerms(false);
    setOpen(true);
  };

  const releaseHold = async (hold: PendingHold) => {
    try {
      const supabase = createClient();
      await supabase.rpc("release_ticket_hold", {
        p_registration_id: hold.registrationId,
      });
      // Bust the cached public event page so the freed seat shows immediately.
      await fetch("/api/revalidate-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registration_id: hold.registrationId }),
      });
    } catch {
      // Best effort — the hold expires on its own after 10 minutes and the
      // cached page refreshes within its short lifetime.
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setOpen(true);
      return;
    }
    // Block closing while reserving, while the Razorpay modal is open, or
    // while a payment is being verified.
    if (busy) return;

    const holdToRelease = pending && !success ? pending : null;
    const wasSuccess = Boolean(success);

    setOpen(false);
    setTier(null);
    setPending(null);
    setSuccess(null);
    setError(null);
    setQuantityText("1");
    setAgreedToTerms(false);

    if (holdToRelease) {
      void releaseHold(holdToRelease).finally(() => router.refresh());
    } else if (wasSuccess) {
      router.refresh();
    }
  };

  const verifyPayment = async (
    hold: PendingHold,
    response: RazorpaySuccessResponse,
    attendee: AttendeeDetails,
  ) => {
    setBusy("verifying");
    setError(null);
    try {
      const verifyResponse = await fetch("/api/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        }),
      });
      const data = (await verifyResponse.json().catch(() => null)) as {
        success?: boolean;
        error?: string;
        registration?: { id: string; status: string } | null;
        email?: { sent?: boolean; id?: string | null } | null;
      } | null;

      if (!verifyResponse.ok || !data?.success) {
        throw new Error(
          data?.error ??
            `We could not verify the payment. If money was deducted, contact us with payment ID ${response.razorpay_payment_id}.`,
        );
      }
      if (!data.registration) {
        throw new Error(
          `Payment was verified but no booking was found to confirm. Contact us with payment ID ${response.razorpay_payment_id}.`,
        );
      }

      setPending(null);
      setSuccess({
        kind: "paid",
        registrationId: data.registration.id,
        tierName: hold.tierName,
        amountPaise: hold.amountPaise,
        quantity: hold.quantity,
        attendeeName: attendee.name,
        attendeeEmail: attendee.email,
        emailSent: Boolean(data.email?.sent),
      });
      setBusy(null);
      setOpen(true);
      router.refresh();
    } catch (err) {
      setBusy(null);
      setError(
        err instanceof Error
          ? err.message
          : "Payment verification failed. Please contact support.",
      );
      setOpen(true);
    }
  };

  const startCheckout = async (hold: PendingHold, attendee: AttendeeDetails) => {
    setError(null);
    setBusy("order");
    try {
      const orderResponse = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registration_id: hold.registrationId }),
      });
      const orderData = (await orderResponse.json().catch(() => null)) as {
        order_id?: string;
        amount?: number;
        currency?: string;
        error?: string;
      } | null;

      if (!orderResponse.ok || !orderData?.order_id) {
        throw new Error(
          orderData?.error ?? "Could not start the payment. Please try again.",
        );
      }

      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      if (!keyId) {
        throw new Error(
          "Payments are not configured (missing NEXT_PUBLIC_RAZORPAY_KEY_ID).",
        );
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error(
          "Could not load the Razorpay checkout. Check your connection and try again.",
        );
      }

      // Close our shadcn/Radix Dialog before opening Razorpay Checkout. While a
      // Radix Dialog is open it sets `pointer-events: none` on <body> and traps
      // focus — Razorpay's modal is a separate iframe appended to <body>, so it
      // inherits that and becomes completely unclickable. Wait for the dialog's
      // close animation to unmount it so body pointer-events and the focus trap
      // are fully released before the Razorpay window appears.
      setBusy("checkout");
      setOpen(false);
      await new Promise((resolve) => setTimeout(resolve, 220));

      const checkout = new window.Razorpay({
        key: keyId,
        amount: orderData.amount ?? hold.amountPaise,
        currency: orderData.currency ?? "INR",
        name: "Fleet Pune",
        description: `${hold.quantity > 1 ? `${hold.quantity} × ` : ""}${hold.tierName} · ${event.name}`,
        order_id: orderData.order_id,
        prefill: {
          name: attendee.name,
          email: attendee.email,
          contact: attendee.contact,
        },
        notes: {
          registration_id: hold.registrationId,
          event_id: event.id,
          ticket_id: tier?.id ?? "",
          quantity: String(hold.quantity),
        },
        theme: { color: "#FF4438" },
        modal: {
          ondismiss: () => {
            const failureDescription = failureRef.current;
            failureRef.current = null;
            setBusy(null);
            setError(
              failureDescription
                ? `${failureDescription} Your seat is still held until ${formatHoldTime(hold.holdExpiresAt)} — retry the payment, or cancel the reservation to release it.`
                : `Payment window closed before completing. Your seat is still held until ${formatHoldTime(hold.holdExpiresAt)} — retry the payment, or cancel the reservation to release it.`,
            );
            setOpen(true);
          },
        },
        handler: (response: RazorpaySuccessResponse) => {
          failureRef.current = null;
          void verifyPayment(hold, response, attendee);
        },
      });

      checkout.on("payment.failed", (response: RazorpayFailureResponse) => {
        // Keep our dialog closed while Razorpay's modal is still on screen so
        // its own retry/close controls stay clickable. The message is shown
        // when the buyer dismisses the Razorpay window.
        failureRef.current =
          response?.error?.description || "The payment failed. Please try again.";
      });

      checkout.open();
    } catch (err) {
      setBusy(null);
      setError(
        err instanceof Error
          ? err.message
          : "Could not start the payment. Please try again.",
      );
      setOpen(true);
    }
  };

  const handleReserve = async (formEvent: React.FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    if (!tier || busy) return;

    const cleanName = attendeeName.trim();
    const cleanEmail = attendeeEmail.trim().toLowerCase();
    const cleanNumber = attendeeNumber.trim();

    if (cleanName.length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (cleanNumber.replace(/\D/g, "").length < 7) {
      setError("Enter a valid phone number (7–15 digits).");
      return;
    }
    if (!agreedToTerms) {
      setError(
        "Tick the box to accept the Terms & Conditions, Privacy Policy and participation waiver.",
      );
      return;
    }
    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > tier.maxPerOrder
    ) {
      setError(
        `Choose between 1 and ${tier.maxPerOrder} ticket${tier.maxPerOrder === 1 ? "" : "s"}.`,
      );
      return;
    }

    setError(null);
    setBusy("reserving");

    try {
      const supabase = createClient();
      // Atomic seat hold: locks the ticket tier, expires stale holds, checks
      // capacity and inserts a pending registration (or confirmed if free).
      const reserveArgs = {
        p_event_id: event.id,
        p_ticket_id: tier.id,
        p_attendee_name: cleanName,
        p_attendee_email: cleanEmail,
        p_attendee_number: cleanNumber,
      };
      let { data, error: rpcError } = await supabase.rpc("reserve_ticket", {
        ...reserveArgs,
        p_quantity: quantity,
      });

      // Until the multi-ticket SQL migration is applied, the RPC only accepts
      // five arguments. Keep single-ticket checkout working until then.
      if (
        rpcError &&
        quantity === 1 &&
        /could not find the function|schema cache/i.test(rpcError.message)
      ) {
        ({ data, error: rpcError } = await supabase.rpc(
          "reserve_ticket",
          reserveArgs,
        ));
      }

      if (rpcError) {
        const message = describeReserveError(
          rpcError.message,
          tier.maxPerOrder,
        );
        setBusy(null);
        setError(message);
        if (/sold out|full|not available|not released/i.test(message)) {
          router.refresh();
        }
        return;
      }

      const reserved = data as ReserveTicketResult | null;
      if (!reserved || typeof reserved.registration_id !== "string") {
        setBusy(null);
        setError("Could not reserve your ticket. Please try again.");
        return;
      }

      const reservedQuantity =
        typeof reserved.quantity === "number" && reserved.quantity > 0
          ? reserved.quantity
          : quantity;

      if (!reserved.requires_payment) {
        // Free tickets are confirmed immediately by reserve_ticket — request the
        // same confirmation email (idempotent; failure never blocks the ticket).
        let emailSent = false;
        try {
          const emailResponse = await fetch("/api/send-ticket-confirmation", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              registration_id: reserved.registration_id,
            }),
          });
          const emailData = (await emailResponse
            .json()
            .catch(() => null)) as { sent?: boolean } | null;
          emailSent = Boolean(emailResponse.ok && emailData?.sent);
        } catch {
          emailSent = false;
        }

        setBusy(null);
        setSuccess({
          kind: "free",
          registrationId: reserved.registration_id,
          tierName: reserved.ticket_name ?? tier.name,
          amountPaise: 0,
          quantity: reservedQuantity,
          attendeeName: cleanName,
          attendeeEmail: cleanEmail,
          emailSent,
        });
        router.refresh();
        return;
      }

      const hold: PendingHold = {
        registrationId: reserved.registration_id,
        holdExpiresAt: reserved.hold_expires_at ?? null,
        tierName: reserved.ticket_name ?? tier.name,
        amountPaise:
          typeof reserved.amount === "number"
            ? reserved.amount
            : tier.price * reservedQuantity * 100,
        quantity: reservedQuantity,
      };
      setPending(hold);
      // /api/create-order revalidates the "event-pages" cache server-side as
      // soon as it reads this pending hold; the page refreshes when checkout
      // finishes/cancels (avoiding an extra refresh before the modal opens).
      await startCheckout(hold, {
        name: cleanName,
        email: cleanEmail,
        contact: cleanNumber,
      });
    } catch (err) {
      setBusy(null);
      setError(
        err instanceof Error
          ? err.message
          : "Could not reserve your ticket. Please try again.",
      );
    }
  };

  const retryPayment = () => {
    if (!pending || busy) return;
    void startCheckout(pending, {
      name: attendeeName.trim(),
      email: attendeeEmail.trim().toLowerCase(),
      contact: attendeeNumber.trim(),
    });
  };

  const cancelReservation = () => {
    if (!pending || busy) return;
    const hold = pending;
    setPending(null);
    setSuccess(null);
    setError(null);
    setOpen(false);
    setTier(null);
    void releaseHold(hold).finally(() => router.refresh());
  };

  return (
    <>
      <section
        id="event-tickets"
        aria-labelledby="event-tickets-heading"
        className="scroll-mt-28"
      >
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <h2
            id="event-tickets-heading"
            className="font-sans text-[20px] font-black uppercase tracking-[-0.03em] text-[#F5F3EF] sm:text-[24px]"
          >
            Tickets
          </h2>
          {tiers.length > 1 && (
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/45">
              {tiers.length} tiers
            </span>
          )}
        </div>

        {tiers.length === 0 ? (
          <div className="border border-white/10 bg-[#16131d] p-4 text-[13.5px] leading-relaxed text-white/70 sm:p-5">
            {soldOut
              ? "Tickets for this event are sold out."
              : "Tickets are not available for this event right now."}
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tiers.map((item) => {
              const isTierSoldOut = item.soldOut;
              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-1.5 border border-white/10 bg-[#16131d] p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-sans text-[16px] font-black uppercase leading-tight tracking-[-0.02em] text-[#F5F3EF]">
                      {item.name}
                    </h3>
                    <span
                      className={`shrink-0 px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-tight ${
                        item.price > 0
                          ? "bg-[#FF4438] text-white"
                          : "bg-white/10 text-[#F5F3EF]"
                      }`}
                    >
                      {formatPrice(item.price)}
                    </span>
                  </div>

                  {item.description && (
                    <p className="text-[13.5px] leading-relaxed text-white/70">
                      {item.description}
                    </p>
                  )}

                  <p className="mt-auto pt-1.5 text-[11px] font-bold uppercase tracking-wider text-white/50">
                    {isTierSoldOut
                      ? "Sold out"
                      : `Up to ${item.maxPerOrder} per order`}
                  </p>

                  {canPurchase ? (
                    <button
                      type="button"
                      disabled={isTierSoldOut}
                      onClick={() => openForTier(item)}
                      className={`mt-3 inline-flex h-10 w-full items-center justify-center gap-2 px-4 text-[11px] font-extrabold uppercase tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4438]/70 ${
                        isTierSoldOut
                          ? "cursor-not-allowed border border-white/10 bg-white/5 text-white/40"
                          : "bg-[#FF4438] text-white hover:bg-[#e63a2f]"
                      }`}
                    >
                      {isTierSoldOut
                        ? "Sold out"
                        : item.price > 0
                          ? `Buy ticket · ${formatPrice(item.price)}`
                          : "Reserve free ticket"}
                    </button>
                  ) : (
                    <p className="mt-3 border border-white/10 px-3 py-2 text-center text-[10.5px] font-bold uppercase tracking-wider text-white/45">
                      {isTierSoldOut ? "Sold out" : "Ticket sales closed"}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <p className="mt-3 text-[11.5px] leading-relaxed text-white/45">
          Tickets are non-refundable and participation is at your own risk. By
          reserving or buying a ticket you agree to our{" "}
          <a
            href="/terms-and-conditions"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#FF4438] underline underline-offset-2 hover:text-white"
          >
            Terms &amp; Conditions
          </a>{" "}
          and{" "}
          <a
            href="/privacy-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#FF4438] underline underline-offset-2 hover:text-white"
          >
            Privacy Policy
          </a>
          .
        </p>
      </section>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-1.5rem)] gap-0 overflow-y-auto overscroll-contain rounded-none border border-white/10 bg-[#111015] p-0 text-white shadow-[0_24px_80px_rgba(0,0,0,0.65)] ring-0 sm:max-w-[460px]">
          <DialogHeader className="border-b border-white/10 px-5 py-4 pr-12 text-left sm:px-6">
            <DialogTitle className="font-sans text-[18px] font-black uppercase tracking-[-0.02em] text-[#F5F3EF]">
              {success
                ? "You're in!"
                : pending
                  ? "Complete your payment"
                  : `Reserve · ${tier?.name ?? "Ticket"}`}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] leading-snug text-white/55">
              {event.name}
              {tier
                ? ` · ${formatPrice(tier.price)}${tier.price > 0 ? " each" : ""}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="px-5 py-5 sm:px-6">
            {success ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 border border-emerald-400/30 bg-emerald-400/10 p-4">
                  <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                    <Check className="size-4" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-[14px] font-bold text-white">
                      {success.kind === "paid"
                        ? "Payment successful — your ticket is confirmed."
                        : "Free ticket confirmed — see you there!"}
                    </p>
                    <p className="text-[12.5px] leading-relaxed text-white/70">
                      {success.attendeeName}, your{" "}
                      {success.quantity > 1
                        ? `${success.quantity} tickets for`
                        : "spot for"}{" "}
                      <span className="font-semibold text-white">
                        {success.tierName}
                      </span>{" "}
                      at {event.name} {success.quantity > 1 ? "are" : "is"}{" "}
                      locked in.
                      {success.kind === "paid" && success.amountPaise > 0
                        ? ` Paid ${formatPrice(success.amountPaise / 100)}.`
                        : ""}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[12.5px]">
                  <dt className="text-white/45">Tier</dt>
                  <dd className="text-right font-semibold text-white">
                    {success.tierName}
                  </dd>
                  <dt className="text-white/45">Quantity</dt>
                  <dd className="text-right font-semibold text-white">
                    {success.quantity}
                  </dd>
                  <dt className="text-white/45">Booking ID</dt>
                  <dd className="break-all text-right font-mono text-[11px] text-white/75">
                    {success.registrationId}
                  </dd>
                </dl>

                <p className="text-[11.5px] leading-relaxed text-white/55">
                  {success.emailSent ? (
                    <>
                      A confirmation email with these details is on its way to{" "}
                      <span className="font-semibold text-white/80">
                        {success.attendeeEmail}
                      </span>
                      . Keep your Booking ID handy and show it at the venue.
                    </>
                  ) : (
                    <>
                      Your booking is confirmed. The confirmation email
                      couldn&apos;t be sent to {success.attendeeEmail} right
                      now — keep your Booking ID handy and show it at the venue.
                    </>
                  )}
                </p>

                <Button
                  type="button"
                  onClick={() => handleOpenChange(false)}
                  className={primaryButtonClass}
                >
                  Done
                </Button>
              </div>
            ) : pending ? (
              <div className="space-y-4">
                {error && (
                  <p role="alert" className={errorBoxClass}>
                    {error}
                  </p>
                )}

                <div className="border border-white/10 bg-white/[0.03] p-3.5 text-[12.5px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold uppercase tracking-tight text-white">
                      {pending.quantity > 1 ? `${pending.quantity} × ` : ""}
                      {pending.tierName}
                    </span>
                    <span className="font-extrabold text-[#FF4438]">
                      {formatPrice(pending.amountPaise / 100)}
                    </span>
                  </div>
                  <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-white/50">
                    <Clock
                      className="mt-0.5 size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    {pending.quantity > 1
                      ? `${pending.quantity} seats held`
                      : "Seat held"}{" "}
                    until {formatHoldTime(pending.holdExpiresAt)} to finish
                    payment. If you don&apos;t pay,{" "}
                    {pending.quantity > 1
                      ? "the seats are released"
                      : "the seat is released"}{" "}
                    automatically.
                  </p>
                </div>

                {busy ? (
                  <Button
                    type="button"
                    disabled
                    className={primaryButtonClass}
                  >
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    {busy === "order"
                      ? "Starting secure checkout…"
                      : busy === "checkout"
                        ? "Waiting for Razorpay…"
                        : "Verifying payment…"}
                  </Button>
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      type="button"
                      onClick={retryPayment}
                      className={`${primaryButtonClass} flex-1`}
                    >
                      <ShieldCheck className="size-4" aria-hidden="true" />
                      {error ? "Retry payment" : "Pay now"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={cancelReservation}
                      className="h-11 rounded-none border-white/20 bg-transparent px-4 text-[11px] font-extrabold uppercase tracking-[-0.01em] text-white/75 shadow-none hover:bg-white/5 hover:text-white"
                    >
                      Cancel reservation
                    </Button>
                  </div>
                )}

                <p className="text-center text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/35">
                  Secured by Razorpay · UPI, cards &amp; netbanking
                </p>
              </div>
            ) : (
              <form onSubmit={handleReserve} className="space-y-4">
                {tier && (
                  <div className="flex items-center justify-between gap-3 border border-white/10 bg-white/[0.03] px-3.5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold uppercase tracking-tight text-white">
                        {tier.name}
                      </p>
                      <p className="text-[11px] text-white/45">
                        {tier.description ??
                          `Up to ${tier.maxPerOrder} per order`}
                      </p>
                    </div>
                    <span className="shrink-0 bg-[#FF4438] px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-tight text-white">
                      {formatPrice(tier.price)}
                    </span>
                  </div>
                )}

                {error && (
                  <p role="alert" className={errorBoxClass}>
                    {error}
                  </p>
                )}

                {tier && (
                  <div className="space-y-2">
                    <Label htmlFor="ticket-quantity" className={labelClass}>
                      Number of tickets
                    </Label>
                    <div className="flex items-stretch gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setQuantityText(String(Math.max(1, quantity - 1)))
                        }
                        disabled={busy !== null || quantity <= 1}
                        aria-label="Decrease ticket quantity"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-white/10 bg-[#16131d] text-white transition-colors hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4438]/70 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Minus className="size-4" aria-hidden="true" />
                      </button>
                      <Input
                        id="ticket-quantity"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={tier.maxPerOrder}
                        step={1}
                        value={quantityText}
                        onChange={(event) => {
                          const raw = event.target.value;
                          if (raw === "") {
                            setQuantityText("");
                            return;
                          }
                          const next = Number.parseInt(raw, 10);
                          if (!Number.isFinite(next)) return;
                          setQuantityText(
                            String(
                              Math.min(
                                tier.maxPerOrder,
                                Math.max(1, next),
                              ),
                            ),
                          );
                        }}
                        onBlur={() => setQuantityText(String(quantity))}
                        disabled={busy !== null || tier.maxPerOrder <= 1}
                        className={`${fieldClass} text-center`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setQuantityText(
                            String(
                              Math.min(tier.maxPerOrder, quantity + 1),
                            ),
                          )
                        }
                        disabled={
                          busy !== null || quantity >= tier.maxPerOrder
                        }
                        aria-label="Increase ticket quantity"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center border border-white/10 bg-[#16131d] text-white transition-colors hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4438]/70 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-[11px] leading-relaxed text-white/45">
                      Up to {tier.maxPerOrder} ticket
                      {tier.maxPerOrder === 1 ? "" : "s"} per order.
                      {quantity > 1
                        ? ` Total: ${formatPrice(tier.price * quantity)}.`
                        : ""}
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="ticket-attendee-name" className={labelClass}>
                    Full name
                  </Label>
                  <Input
                    id="ticket-attendee-name"
                    value={attendeeName}
                    onChange={(e) => setAttendeeName(e.target.value)}
                    placeholder="e.g. Pranav Kunjir"
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                    disabled={busy !== null}
                    className={fieldClass}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ticket-attendee-email" className={labelClass}>
                    Email
                  </Label>
                  <Input
                    id="ticket-attendee-email"
                    type="email"
                    inputMode="email"
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    maxLength={254}
                    autoComplete="email"
                    disabled={busy !== null}
                    className={fieldClass}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ticket-attendee-number" className={labelClass}>
                    Phone number
                  </Label>
                  <Input
                    id="ticket-attendee-number"
                    type="tel"
                    inputMode="tel"
                    value={attendeeNumber}
                    onChange={(e) => setAttendeeNumber(e.target.value)}
                    placeholder="+91 98765 43210"
                    required
                    minLength={7}
                    maxLength={20}
                    autoComplete="tel"
                    disabled={busy !== null}
                    className={fieldClass}
                  />
                </div>

                <div className="flex items-start gap-3 border border-white/10 bg-white/[0.03] p-3.5">
                  <input
                    id="ticket-terms"
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setAgreedToTerms(checked);
                      if (checked && error?.includes("Terms & Conditions")) {
                        setError(null);
                      }
                    }}
                    disabled={busy !== null}
                    aria-required="true"
                    aria-invalid={Boolean(
                      error?.includes("Terms & Conditions"),
                    )}
                    aria-describedby="ticket-terms-details"
                    className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[#FF4438] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4438] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111015] disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <p
                    id="ticket-terms-details"
                    className="text-[12px] leading-relaxed text-white/65"
                  >
                    <label
                      htmlFor="ticket-terms"
                      className="cursor-pointer font-bold text-white/85"
                    >
                      I agree to the event Terms &amp; Conditions, Privacy
                      Policy and participation waiver.
                    </label>{" "}
                    I understand that participation is at my own risk, Fleet
                    Pune and its organisers are not responsible for injuries or
                    loss, and tickets are non-refundable.{" "}
                    <a
                      href="/terms-and-conditions"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#FF4438] underline underline-offset-2 hover:text-white"
                    >
                      View Terms &amp; Conditions
                    </a>{" "}
                    ·{" "}
                    <a
                      href="/privacy-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#FF4438] underline underline-offset-2 hover:text-white"
                    >
                      Privacy Policy
                    </a>
                  </p>
                </div>

                <p className="text-[11.5px] leading-relaxed text-white/45">
                  {tier && tier.price > 0
                    ? `Submitting holds your ${quantity > 1 ? `${quantity} seats` : "seat"} for 10 minutes while you pay securely with Razorpay. If you don't finish, ${quantity > 1 ? "the seats are" : "the seat is"} released automatically.`
                    : `${quantity > 1 ? `${quantity} free tickets` : "Free ticket"} — confirmed instantly, no payment needed.`}
                </p>

                <Button
                  type="submit"
                  disabled={busy !== null}
                  className={primaryButtonClass}
                >
                  {busy ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Ticket className="size-4" aria-hidden="true" />
                  )}
                  {busy === "reserving"
                    ? quantity > 1
                      ? "Reserving your tickets…"
                      : "Reserving your spot…"
                    : busy === "order"
                      ? "Starting secure checkout…"
                      : tier && tier.price > 0
                        ? `Continue to pay · ${formatPrice(tier.price * quantity)}`
                        : quantity > 1
                          ? `Confirm ${quantity} free tickets`
                          : "Confirm free ticket"}
                </Button>
              </form>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
