import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

/**
 * Supabase sends email confirmation links (and other PKCE flows) here with a
 * one-time `code`. Exchange it for a cookie-based session, then send the member
 * on to the page they were heading for.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") ?? "/login";
  const next =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/login";

  if (code) {
    const supabase = createClient(await cookies());
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL(next, request.url));
    }
  }

  return NextResponse.redirect(new URL("/login?error=link_expired", request.url));
}
