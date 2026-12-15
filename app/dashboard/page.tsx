import type { Metadata } from "next";
import { getAdminGate } from "@/app/lib/admin";
import EventCreationForm from "@/components/dashboard/event-creation-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Create Event",
};

export default async function DashboardPage() {
  // The dashboard layout already gates /dashboard; this keeps the page safe on
  // its own too and never renders the CMS for non-admins.
  const gate = await getAdminGate();

  if (gate.status !== "admin") {
    return null;
  }

  return (
    <div className="-mx-4 -my-6 flex-1 bg-black px-4 py-8 text-white sm:-mx-6 sm:-my-8 sm:px-8 sm:py-10">
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <header className="space-y-3">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#bef264]">
            <span
              className="inline-block size-1.5 rounded-full bg-[#bef264]"
              aria-hidden="true"
            />
            Admin · Event CMS
          </p>
          <h1 className="text-3xl font-black uppercase leading-[0.95] tracking-[-0.03em] text-white sm:text-4xl md:text-5xl">
            Create an event
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-white/60 sm:text-[15px]">
            Fill in the event details, upload up to six photos and configure your
            ticket tiers. Publishing uploads the photos to Supabase Storage,
            inserts the event into{" "}
            <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[12px] text-[#bef264]">
              public.events
            </code>
            , then saves every tier to{" "}
            <code className="rounded bg-white/10 px-1 py-0.5 font-mono text-[12px] text-[#bef264]">
              public.ticket_tiers
            </code>
            .
          </p>
        </header>

        <EventCreationForm />
      </div>
    </div>
  );
}
