import { createClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client using the secret key (bypasses RLS).
 * Used by /api/create-order and /api/verify-payment to read and update
 * public.registration rows. Never import this from a Client Component.
 *
 * Requires SUPABASE_SECRET_KEY (new sb_secret_… key) — or the legacy
 * SUPABASE_SERVICE_ROLE_KEY — in the server environment. Returns null when the
 * secret is missing so callers can return a clear configuration error.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !secretKey) {
    return null;
  }

  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
