import { NextResponse } from "next/server";
import { isAdminRequest } from "@/app/lib/request-auth";

/**
 * Lightweight admin probe used by the client `AdminEventActions` bar on the
 * (statically cached) public event page. Keeps cookie reads out of the page
 * render so the whole event page can be prerendered and served from the CDN.
 */
export async function GET() {
  const isAdmin = await isAdminRequest();
  return NextResponse.json(
    { isAdmin },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
