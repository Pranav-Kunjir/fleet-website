"use client";

import { useRef, useState } from "react";
import {
  AlignLeft,
  CalendarDays,
  Images,
  Loader2,
  MapPin,
  Send,
  Ticket,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Toaster } from "@/components/ui/sonner";
import {
  fieldClass,
  labelClass,
  selectContentClass,
  selectItemClass,
  selectTriggerClass,
} from "@/components/dashboard/form-styles";
import {
  MarkdownEditor,
  type MarkdownTab,
} from "@/components/dashboard/markdown-editor";
import {
  PhotoUploader,
  type PhotoItem,
} from "@/components/dashboard/photo-uploader";
import {
  TicketTierBuilder,
  createInitialTier,
  type TicketTierDraft,
} from "@/components/dashboard/ticket-tier-builder";
import { compressImageToWebp } from "@/components/dashboard/image-utils";

const EVENTS_BUCKET = "event_page_photos";

// Optional quick-pick suggestions; the field accepts any free text.
const SPORT_SUGGESTIONS = ["Run", "Football", "Cricket", "Badminton", "Social"];

const STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "sold_out", label: "Sold out" },
  { value: "completed", label: "Completed" },
] as const;

type EventStatus = (typeof STATUSES)[number]["value"];

const DEFAULT_EVENT_CAP = "20";
const DEFAULT_EVENT_STATUS: EventStatus = "published";
const INITIAL_TIER_ID = "tier-1";

/** URL-safe slug: lowercase, accents stripped, runs of non-alphanumerics → "-". */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 80);
}

/** <input type="time"> gives "HH:MM" (or "HH:MM:SS"); Postgres `time` wants seconds. */
function toPgTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

function describeEventInsertError(
  error: { code?: string | null; message?: string | null } | null,
): string {
  if (!error) return "The event could not be saved.";
  if (error.code === "23505") {
    return "That event slug is already in use. Pick a different slug and try again.";
  }
  if (error.message?.toLowerCase().includes("row-level security")) {
    return "This account is not allowed to create events (blocked by RLS). Ask the site owner to apply the events insert policy.";
  }
  return error.message ?? "The event could not be saved.";
}

const RequiredMark = () => (
  <span className="ml-0.5 text-[#bef264]" aria-hidden="true">
    *
  </span>
);

function FormSection({
  step,
  title,
  description,
  icon,
  children,
}: {
  step: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#bef264]/10 text-[#bef264]">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#bef264]">
            Step {step}
          </p>
          <h2 className="text-base font-semibold text-white sm:text-lg">
            {title}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-white/50 sm:text-[13px]">
            {description}
          </p>
        </div>
      </div>
      {children}
    </section>
  );
}

export default function EventCreationForm() {
  // Event fields (mirror public.events columns 1:1)
  const [eventName, setEventName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [sport, setSport] = useState("");
  const [description, setDescription] = useState("");
  const [mdTab, setMdTab] = useState<MarkdownTab>("write");
  const [eventDate, setEventDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [locationName, setLocationName] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [driveUrl, setDriveUrl] = useState("");
  const [cap, setCap] = useState(DEFAULT_EVENT_CAP);
  const [status, setStatus] = useState<EventStatus>(DEFAULT_EVENT_STATUS);

  // Photos + ticket tiers
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [tiers, setTiers] = useState<TicketTierDraft[]>([
    createInitialTier(INITIAL_TIER_ID),
  ]);
  const tierSeq = useRef(2);
  const nextTierId = () => `tier-${tierSeq.current++}`;

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);

  const handleEventNameChange = (value: string) => {
    setEventName(value);
    if (!slugTouched) setSlug(slugify(value));
  };

  const handleSlugChange = (value: string) => {
    setSlugTouched(true);
    setSlug(slugify(value));
  };

  const resetForm = (photoSnapshot: PhotoItem[]) => {
    photoSnapshot.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));

    setEventName("");
    setSlug("");
    setSlugTouched(false);
    setSport("");
    setDescription("");
    setMdTab("write");
    setEventDate("");
    setStartTime("");
    setEndTime("");
    setLocationName("");
    setMapUrl("");
    setDriveUrl("");
    setCap(DEFAULT_EVENT_CAP);
    setStatus(DEFAULT_EVENT_STATUS);

    setPhotos([]);
    tierSeq.current = 2;
    setTiers([createInitialTier(INITIAL_TIER_ID)]);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    // --- Client-side validation beyond native form validation -------------
    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      setMdTab("write");
      toast.error("Event description is required.");
      return;
    }

    const finalSlug = slugify(slug || eventName);
    if (!finalSlug) {
      toast.error("Add an event name (or slug) so we can generate the URL.");
      return;
    }
    if (finalSlug !== slug) setSlug(finalSlug);

    const finalCap = Number.parseInt(cap, 10);
    if (!Number.isFinite(finalCap) || finalCap < 1) {
      toast.error("Event capacity must be at least 1.");
      return;
    }

    const finalSport = sport.trim();
    if (!finalSport) {
      toast.error("Event sport is required.");
      return;
    }

    const tiersSnapshot = tiers.map((tier) => ({ ...tier }));
    for (const [index, tier] of tiersSnapshot.entries()) {
      if (!tier.ticket_name.trim()) {
        toast.error(`Ticket tier ${index + 1} needs a name.`);
        return;
      }
      const tierCap = Number.parseInt(tier.ticket_cap, 10);
      if (!Number.isFinite(tierCap) || tierCap < 1) {
        toast.error(`Ticket tier ${index + 1} needs a capacity of at least 1.`);
        return;
      }
      const tierPrice = Number.parseInt(tier.ticket_price || "0", 10);
      if (!Number.isFinite(tierPrice) || tierPrice < 0) {
        toast.error(`Ticket tier ${index + 1} has an invalid price.`);
        return;
      }
    }

    const photosSnapshot = [...photos];
    const finalName = eventName.trim();
    const finalLocation = locationName.trim();

    setSubmitting(true);
    setProgress(photosSnapshot.length > 0 ? "Preparing photos…" : "Publishing event…");

    const supabase = createClient();
    const uploadedPaths: string[] = [];
    let eventCreated = false;

    try {
      // 1 — compress every photo in the browser and upload it to Supabase Storage
      const photoUrls: string[] = [];
      if (photosSnapshot.length > 0) {
        const stamp = Date.now();
        for (let index = 0; index < photosSnapshot.length; index++) {
          setProgress(
            `Converting photo ${index + 1} of ${photosSnapshot.length} to WebP…`,
          );
          const webp = await compressImageToWebp(photosSnapshot[index].file);

          setProgress(
            `Uploading photo ${index + 1} of ${photosSnapshot.length}…`,
          );
          const filePath = `${finalSlug}/${stamp}-${index}.webp`;
          const { error: uploadError } = await supabase.storage
            .from(EVENTS_BUCKET)
            .upload(filePath, webp, {
              contentType: "image/webp",
              cacheControl: "31536000",
              upsert: false,
            });

          if (uploadError) {
            throw new Error(
              `Photo ${index + 1} failed to upload: ${uploadError.message}`,
            );
          }

          uploadedPaths.push(filePath);
          const { data: publicUrlData } = supabase.storage
            .from(EVENTS_BUCKET)
            .getPublicUrl(filePath);
          photoUrls.push(publicUrlData.publicUrl);
        }
      }

      // 2 — insert the event row and read back its id
      setProgress("Saving event…");
      const { data: insertedEvent, error: eventError } = await supabase
        .from("events")
        .insert({
          event_name: finalName,
          event_slug: finalSlug,
          event_sport: finalSport,
          event_description: trimmedDescription,
          event_date: eventDate,
          event_start_time: toPgTime(startTime),
          event_end_time: endTime ? toPgTime(endTime) : null,
          event_location_name: finalLocation,
          event_map_url: mapUrl.trim() || null,
          event_drive: driveUrl.trim() || null,
          event_cap: finalCap,
          event_status: status,
          event_photos: photoUrls,
        })
        .select("id")
        .single();

      if (eventError || !insertedEvent) {
        throw new Error(describeEventInsertError(eventError));
      }

      const eventId = insertedEvent.id as string;
      eventCreated = true;

      // 3 — bulk insert every configured ticket tier
      setProgress("Saving ticket tiers…");
      const tierRows = tiersSnapshot.map((tier) => ({
        event_id: eventId,
        ticket_name: tier.ticket_name.trim(),
        ticket_description: tier.ticket_description.trim() || null,
        ticket_cap: Number.parseInt(tier.ticket_cap, 10),
        ticket_price: Number.parseInt(tier.ticket_price || "0", 10) || 0,
      }));

      const { error: tiersError } = await supabase
        .from("ticket_tiers")
        .insert(tierRows);

      if (tiersError) {
        // Roll back the event so we never leave a half-created listing behind.
        await supabase.from("events").delete().eq("id", eventId);
        eventCreated = false;
        throw new Error(
          `Ticket tiers could not be saved, so the event was rolled back: ${tiersError.message}`,
        );
      }

      // 4 — success: toast with a direct link, then reset everything
      const href = `/events/${finalSlug}`;
      toast.success(
        <span>
          Event published —{" "}
          <a
            href={href}
            className="font-semibold text-[#bef264] underline underline-offset-2 hover:text-[#d9f99d]"
          >
            {href}
          </a>
        </span>,
        {
          description: `${tierRows.length} ticket tier${tierRows.length === 1 ? "" : "s"} created${
            photoUrls.length > 0
              ? ` · ${photoUrls.length} photo${photoUrls.length === 1 ? "" : "s"} uploaded`
              : ""
          }.`,
        },
      );

      resetForm(photosSnapshot);
    } catch (error) {
      // If the event never made it into the database, remove orphaned uploads.
      if (!eventCreated && uploadedPaths.length > 0) {
        await supabase.storage.from(EVENTS_BUCKET).remove(uploadedPaths);
      }
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong while creating the event.",
      );
    } finally {
      setSubmitting(false);
      setProgress(null);
    }
  };

  const statusLabel =
    STATUSES.find((option) => option.value === status)?.label ?? status;

  return (
    <>
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          style: {
            background: "#0a0a0a",
            border: "1px solid rgba(255,255,255,0.12)",
            color: "#ffffff",
            borderRadius: "12px",
          },
        }}
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <fieldset
          disabled={submitting}
          className="m-0 min-w-0 space-y-6 border-0 p-0"
        >
          {/* ------------------------------------------------ 01 Event basics */}
          <FormSection
            step="01"
            title="Event basics"
            description="Name, live URL, sport and the Markdown description runners see on the event page."
            icon={<AlignLeft className="size-4" aria-hidden="true" />}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="event_name" className={labelClass}>
                  Event name
                  <RequiredMark />
                </Label>
                <Input
                  id="event_name"
                  name="event_name"
                  value={eventName}
                  onChange={(e) => handleEventNameChange(e.target.value)}
                  placeholder="KP Sunday 5K Community Run"
                  required
                  maxLength={120}
                  autoComplete="off"
                  className={fieldClass}
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="event_slug" className={labelClass}>
                  Event slug
                  <RequiredMark />
                </Label>
                <div className="flex items-center overflow-hidden rounded-lg border border-white/10 bg-white/[0.04] focus-within:border-[#bef264] focus-within:ring-2 focus-within:ring-[#bef264]/25">
                  <span className="hidden select-none border-r border-white/10 px-3 py-2 text-xs text-white/40 sm:inline">
                    /events/
                  </span>
                  <Input
                    id="event_slug"
                    name="event_slug"
                    value={slug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    placeholder="kp-sunday-5k"
                    required
                    maxLength={80}
                    autoComplete="off"
                    spellCheck={false}
                    className="h-10 rounded-none border-0 bg-transparent px-3 font-mono text-[13px] text-white shadow-none focus-visible:ring-0"
                  />
                </div>
                <p className="text-xs text-white/40">
                  Auto-generated from the event name — edit it to customise the
                  URL. Lowercase letters, numbers and hyphens only.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_sport" className={labelClass}>
                  Sport
                  <RequiredMark />
                </Label>
                <Input
                  id="event_sport"
                  name="event_sport"
                  list="event-sport-suggestions"
                  value={sport}
                  onChange={(e) => setSport(e.target.value)}
                  placeholder="Type a sport — e.g. Run, Pickleball, Cycling"
                  required
                  maxLength={60}
                  autoComplete="off"
                  className={fieldClass}
                />
                <datalist id="event-sport-suggestions">
                  {SPORT_SUGGESTIONS.map((suggestion) => (
                    <option key={suggestion} value={suggestion} />
                  ))}
                </datalist>
                <p className="text-xs text-white/40">
                  Free text — type any sport or activity. Suggestions appear as
                  you type.
                </p>
              </div>

              <div className="hidden sm:block" aria-hidden="true" />

              <div className="sm:col-span-2">
                <MarkdownEditor
                  id="event_description"
                  value={description}
                  onChange={setDescription}
                  tab={mdTab}
                  onTabChange={setMdTab}
                  disabled={submitting}
                  required
                  label="Event description"
                  placeholder={
                    "Write the event details in Markdown…\n\n**What to expect**\n- 5K loop around the park\n- Water station at 2.5 km\n- Post-run coffee for everyone"
                  }
                  hint="Supports Markdown: **bold**, _italics_, headings, lists, links and more. Use Live Preview to check the formatting."
                />
              </div>
            </div>
          </FormSection>

          {/* --------------------------------------------- 02 Schedule & venue */}
          <FormSection
            step="02"
            title="Schedule & venue"
            description="When and where the event happens, plus optional map and post-event gallery links."
            icon={<CalendarDays className="size-4" aria-hidden="true" />}
          >
            <div className="grid gap-5 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="event_date" className={labelClass}>
                  Event date
                  <RequiredMark />
                </Label>
                <Input
                  id="event_date"
                  name="event_date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  required
                  className={`${fieldClass} [color-scheme:dark]`}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_start_time" className={labelClass}>
                  Start time
                  <RequiredMark />
                </Label>
                <Input
                  id="event_start_time"
                  name="event_start_time"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                  className={`${fieldClass} [color-scheme:dark]`}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_end_time" className={labelClass}>
                  End time
                  <span className="ml-1 normal-case tracking-normal text-white/35">
                    optional
                  </span>
                </Label>
                <Input
                  id="event_end_time"
                  name="event_end_time"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className={`${fieldClass} [color-scheme:dark]`}
                />
              </div>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="event_location_name" className={labelClass}>
                  Location name
                  <RequiredMark />
                </Label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/35"
                    aria-hidden="true"
                  />
                  <Input
                    id="event_location_name"
                    name="event_location_name"
                    value={locationName}
                    onChange={(e) => setLocationName(e.target.value)}
                    placeholder="Waghiskar Garden, KP"
                    required
                    maxLength={140}
                    autoComplete="off"
                    className={`${fieldClass} pl-9`}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_map_url" className={labelClass}>
                  Google Maps link
                  <span className="ml-1 normal-case tracking-normal text-white/35">
                    optional
                  </span>
                </Label>
                <Input
                  id="event_map_url"
                  name="event_map_url"
                  type="url"
                  inputMode="url"
                  value={mapUrl}
                  onChange={(e) => setMapUrl(e.target.value)}
                  placeholder="https://maps.google.com/…"
                  autoComplete="off"
                  className={fieldClass}
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="event_drive" className={labelClass}>
                  Post-event gallery link (Google Drive)
                  <span className="ml-1 normal-case tracking-normal text-white/35">
                    optional
                  </span>
                </Label>
                <Input
                  id="event_drive"
                  name="event_drive"
                  type="url"
                  inputMode="url"
                  value={driveUrl}
                  onChange={(e) => setDriveUrl(e.target.value)}
                  placeholder="https://drive.google.com/…"
                  autoComplete="off"
                  className={fieldClass}
                />
                <p className="text-xs text-white/40">
                  Add this after the event once photos are edited — it shows as
                  the gallery button on the event page.
                </p>
              </div>
            </div>
          </FormSection>

          {/* ------------------------------------------ 03 Capacity & status */}
          <FormSection
            step="03"
            title="Capacity & publish status"
            description="Total seats for the event and whether it goes live immediately."
            icon={<Users className="size-4" aria-hidden="true" />}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="event_cap" className={labelClass}>
                  Event capacity
                  <RequiredMark />
                </Label>
                <Input
                  id="event_cap"
                  name="event_cap"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={cap}
                  onChange={(e) => setCap(e.target.value)}
                  required
                  className={fieldClass}
                />
                <p className="text-xs text-white/40">
                  Total number of people who can attend across all ticket tiers.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_status" className={labelClass}>
                  Event status
                  <RequiredMark />
                </Label>
                <Select
                  value={status}
                  onValueChange={(value) => setStatus(value as EventStatus)}
                >
                  <SelectTrigger id="event_status" className={selectTriggerClass}>
                    <SelectValue placeholder="Choose a status" />
                  </SelectTrigger>
                  <SelectContent className={selectContentClass}>
                    {STATUSES.map((option) => (
                      <SelectItem
                        key={option.value}
                        value={option.value}
                        className={selectItemClass}
                      >
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-white/40">
                  Published events are visible to everyone; drafts stay hidden.
                </p>
              </div>
            </div>
          </FormSection>

          {/* ----------------------------------------------------- 04 Photos */}
          <FormSection
            step="04"
            title="Event photos"
            description="Up to 6 photos, stored in the event_page_photos bucket and saved to event_photos."
            icon={<Images className="size-4" aria-hidden="true" />}
          >
            <PhotoUploader
              photos={photos}
              onChange={setPhotos}
              disabled={submitting}
            />
          </FormSection>

          {/* ------------------------------------------------ 05 Ticket tiers */}
          <FormSection
            step="05"
            title="Ticket tiers"
            description="Every tier here is inserted into public.ticket_tiers against the new event."
            icon={<Ticket className="size-4" aria-hidden="true" />}
          >
            <TicketTierBuilder
              tiers={tiers}
              onChange={setTiers}
              nextId={nextTierId}
              disabled={submitting}
            />
          </FormSection>
        </fieldset>

        {/* ------------------------------------------------------ Submit bar */}
        <div className="flex flex-col gap-4 rounded-2xl border border-[#bef264]/25 bg-[#bef264]/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">
              Publishing creates everything in one go
            </p>
            <p
              className="mt-0.5 text-xs text-white/55"
              aria-live="polite"
              role="status"
            >
              {submitting && progress
                ? progress
                : `${photos.length} photo${photos.length === 1 ? "" : "s"} · ${tiers.length} ticket tier${tiers.length === 1 ? "" : "s"} · status ${statusLabel}`}
            </p>
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="h-11 shrink-0 gap-2 rounded-lg bg-[#bef264] px-6 text-sm font-bold text-black shadow-none hover:bg-[#d9f99d] focus-visible:ring-2 focus-visible:ring-[#bef264] focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="size-4" aria-hidden="true" />
            )}
            {submitting ? "Publishing…" : "Publish Event"}
          </Button>
        </div>
      </form>
    </>
  );
}
