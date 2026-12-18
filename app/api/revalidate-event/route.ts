import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminRequest } from "@/app/lib/request-auth";
import { createAdminClient } from "@/utils/supabase/admin";

interface RevalidateBody {
  registration_id?: string;
}

/**
 * Busts cached public event data immediately.
 *
 *  - Admin actions (edit/create/delete): invalidates all event pages + the
 *    /events list. Authorised by the admin session cookie.
 *  - Public ticket actions (hold placed/released/cancelled): invalidates only
 *    that event's page (resolved from the registration row) so the seat count
 *    updates without rebuilding every other event page.
 */
export async function POST(request: Request) {
  let body: RevalidateBody = {};
  try {
    body = (await request.json()) as RevalidateBody;
  } catch {
    // Empty body is fine for admin-session invalidation.
  }

  if (await isAdminRequest()) {
    revalidateTag("event-pages", { expire: 0 });
    revalidateTag("events-list", { expire: 0 });
    return NextResponse.json({ revalidated: true });
  }

  const registrationId =
    typeof body?.registration_id === "string"
      ? body.registration_id.trim()
      : "";

  if (!registrationId) {
    return NextResponse.json(
      { revalidated: false, error: "Not allowed." },
      { status: 403 },
    );
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        revalidated: false,
        error: "Server is missing SUPABASE_SECRET_KEY.",
      },
      { status: 500 },
    );
  }

  const { data: registration, error } = await admin
    .from("registration")
    .select("id, event_id")
    .eq("id", registrationId)
    .maybeSingle<{ id: string; event_id: string | null }>();

  if (error || !registration) {
    return NextResponse.json(
      { revalidated: false, error: "Registration not found." },
      { status: 404 },
    );
  }

  if (registration.event_id) {
    revalidateTag(`event-id:${registration.event_id}`, { expire: 0 });
  } else {
    revalidateTag("event-pages", { expire: 0 });
  }
  return NextResponse.json({ revalidated: true });
}
