import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

/**
 * Route-handler helper: is the current request carrying a signed-in admin's
 * cookies (verified JWT + a row in public.admins)? Uses the cookie-bound
 * Supabase client directly so it works in Route Handlers.
 */
export async function isAdminRequest(): Promise<boolean> {
  try {
    const cookieStore = await cookies();

    // Anonymous visitors have no Supabase session cookie. Skip creating the
    // auth client + verifying a JWT (a network round trip) for them.
    const hasAuthCookie = cookieStore
      .getAll()
      .some(
        (cookie) =>
          cookie.name.startsWith("sb-") &&
          cookie.name.includes("-auth-token"),
      );
    if (!hasAuthCookie) return false;

    const supabase = createClient(cookieStore);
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
