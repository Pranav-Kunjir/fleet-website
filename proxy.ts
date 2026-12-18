import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * True when the request carries a Supabase Auth session cookie (whole or
 * chunked, e.g. `sb-<ref>-auth-token` / `…-auth-token.0`).
 */
function hasSupabaseAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some(
      (cookie) =>
        cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"),
    );
}

/**
 * Next.js 16 calls this file `proxy.ts` (it was `middleware.ts` on Next 15 and
 * earlier). It runs before every matched request so Supabase Auth can refresh
 * expired access tokens and write the new session cookies back to the response.
 *
 * Without it, server components can never persist a refreshed token and members
 * get signed out at random.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let isSignedIn = false;

  // Public visitors have no Supabase session cookie. Skip building the auth
  // client and verifying a JWT for them — only signed-in requests need the
  // refresh round trip.
  if (hasSupabaseAuthCookie(request)) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet, headers) {
            // Make the refreshed cookies visible to the server render below.
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value),
            );

            response = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options),
            );

            // Keep CDNs from caching a response that carries a session token.
            Object.entries(headers).forEach(([key, value]) =>
              response.headers.set(key, value),
            );
          },
        },
      },
    );

    try {
      // Verifies the JWT signature and refreshes the session when it is close
      // to expiring. Never use getSession() here — it trusts the unverified
      // cookie.
      const { data } = await supabase.auth.getClaims();
      isSignedIn = Boolean(data?.claims?.sub);
    } catch {
      // A failed refresh must not take the whole site down; the request
      // continues unauthenticated and the route then redirects on its own.
    }
  }

  // Optimistic redirect for the dashboard. The authoritative check — is this
  // user_id in public.admins? — lives in app/dashboard/layout.tsx, so a
  // signed-in non-admin still gets the "contact the website creator" screen
  // instead of a redirect loop.
  if (!isSignedIn && request.nextUrl.pathname.startsWith("/dashboard")) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", "/dashboard");
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Only auth-aware routes need the Supabase session-refresh round trip:
     *  - /dashboard/*  : admin gate + session refresh
     *  - /login        : reads the viewer server-side
     *  - /api/admin/me : admin probe used by the public event page's client island
     *
     * Public pages (/ and /events*) are fully static/CDN-cached and never read
     * cookies, so they skip this middleware entirely.
     */
    "/dashboard/:path*",
    "/login",
    "/api/admin/me",
  ],
};
