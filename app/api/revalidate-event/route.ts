import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";

interface RevalidateBody {
  registration_id?: string;
}

/**
 * Admin session check (dashboard edit/create/delete actions). Uses the cookie
 * bound client directly — no React `cache` / `io()` needed in a route handler.
 */
async function isAdminRequest(): Promise<boolean> {
  try {
    const supabase = createClient(await cookies());
    const { data, error } = await supabase.auth.getClaims();
    const userId = data?.claims?.sub;
    if (error || !userId) return false;

    const { data: adminRow } = await supabase
      .from("admins")
      .select("id")
      .eq("id", userId)
      .maybeSingle<{ id: string }>();

    return Boolean(adminRow);
  } catch {
    return false;
  }
}

/**
 * Busts the cached public event pages + /events list immediately.
 *
 *  - Admin actions (edit/create/delete event): authorised by the admin session.
 *  - Public ticket actions (hold placed/released/cancelled): must reference a
 *    real registration id, verified with the server-only admin client.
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
    .select("id")
    .eq("id", registrationId)
    .maybeSingle<{ id: string }>();

  if (error || !registration) {
    return NextResponse.json(
      { revalidated: false, error: "Registration not found." },
      { status: 404 },
    );
  }

  revalidateTag("event-pages", { expire: 0 });
  return NextResponse.json({ revalidated: true });
}
