/**
 * Client-safe helpers for the `event_page_photos` storage bucket. No server-only
 * imports so both the browser form and server components can use these.
 */
export const EVENT_PHOTO_BUCKET = "event_page_photos";

/**
 * Extracts the storage object path from a Supabase public URL, e.g.
 * `https://<ref>.supabase.co/storage/v1/object/public/event_page_photos/paddle-up/123-0.webp`
 * → `paddle-up/123-0.webp`. Returns null for URLs outside the bucket.
 */
export function eventPhotoPathFromPublicUrl(url: string): string | null {
  const marker = `/storage/v1/object/public/${EVENT_PHOTO_BUCKET}/`;
  const index = url.indexOf(marker);
  if (index === -1) return null;

  const path = url.slice(index + marker.length).split("?")[0];
  if (!path) return null;

  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}
