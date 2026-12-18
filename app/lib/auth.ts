import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

export interface SessionUser {
  id: string;
  email: string | null;
}

export interface AdminRecord extends SessionUser {
  createdAt: string;
}

export interface AuthViewer {
  user: SessionUser;
  /** Non-null only when the signed-in user has a row in `public.admins`. */
  admin: AdminRecord | null;
}

export interface AdminRow {
  id: string;
  email: string;
  created_at: string;
}

/**
 * Data-access helper. Two steps, both server-side only:
 *
 *   1. `getClaims()` reads the session cookie and *verifies the JWT signature*.
 *      The id used below is `claims.sub` — not something the browser told us.
 *   2. Ask Postgres: is there a row in `public.admins` whose `id` equals that
 *      uuid? Row Level Security decides what the query can see, so a regular
 *      member gets zero rows back even if they tamper with the request.
 *
 * A missing row, a failing query and an invalid token all end up as
 * `admin: null`, so the gate fails closed.
 *
 * This reads runtime data (`cookies()`), so with `cacheComponents` enabled any
 * component that calls it must sit behind a `<Suspense>` boundary or the route
 * must opt out with `instant = false`.
 */
export const getViewer = cache(async (): Promise<AuthViewer | null> => {
  // Supabase's auth client calls Date.now() internally while checking token
  // expiry. With Cache Components enabled, Next.js flags that as an "unstable
  // value while prerendering" unless it happens after an explicit request-time
  // boundary. io() suspends during prerender and resolves immediately on real
  // requests, so the session read below is always treated as request-time work.
  await io();

  const supabase = createClient(await cookies());
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    return null;
  }

  const user: SessionUser = {
    id: data.claims.sub,
    email: data.claims.email ?? null,
  };

  const { data: row, error: adminError } = await supabase
    .from("admins")
    .select("id, email, created_at")
    .eq("id", user.id)
    .maybeSingle<AdminRow>();

  // A schema/permission problem must not look like "this person is not an admin"
  // without a trace — log it so a broken table shape is diagnosable.
  if (adminError) {
    console.error(
      `[auth] Could not read public.admins for user ${user.id}: ${adminError.message}`,
    );
  }

  return {
    user,
    admin: row
      ? {
          id: row.id,
          email: row.email,
          createdAt: row.created_at,
        }
      : null,
  };
});

export async function getCurrentUser(): Promise<SessionUser | null> {
  const viewer = await getViewer();
  return viewer?.user ?? null;
}

export async function getCurrentAdmin(): Promise<AdminRecord | null> {
  const viewer = await getViewer();
  return viewer?.admin ?? null;
}
