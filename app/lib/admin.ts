import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import {
  getViewer,
  type AdminRecord,
  type AdminRow,
  type SessionUser,
} from "@/app/lib/auth";

/**
 * Result of checking the current visitor against `public.admins`.
 *
 * `denied` means "signed in, but that user id is not in the admins table".
 * That is the only value that renders the "contact the website creator"
 * screen — it is not an error, it is the normal state for regular members.
 */
export type AdminGate =
  | { status: "admin"; admin: AdminRecord }
  | { status: "denied"; user: SessionUser }
  | { status: "anonymous" };

/**
 * The single access decision for the dashboard:
 *
 *   signed out                    → anonymous
 *   signed in, no matching id row → denied
 *   signed in, id row exists      → admin
 */
export async function getAdminGate(): Promise<AdminGate> {
  const viewer = await getViewer();

  if (!viewer) {
    return { status: "anonymous" };
  }

  if (!viewer.admin) {
    return { status: "denied", user: viewer.user };
  }

  return { status: "admin", admin: viewer.admin };
}

function toAdminRecord(row: AdminRow): AdminRecord {
  return {
    id: row.id,
    email: row.email,
    createdAt: row.created_at,
  };
}

/**
 * Reads the admin directory. RLS decides what comes back: admins receive every
 * row, everyone else receives none, so this is safe to call from a page that has
 * already passed the gate.
 */
export async function getAdminDirectory(): Promise<AdminRecord[]> {
  const supabase = createClient(await cookies());
  const { data } = await supabase
    .from("admins")
    .select("id, email, created_at")
    .order("created_at", { ascending: true });

  return ((data ?? []) as AdminRow[]).map(toAdminRecord);
}

export async function countAdmins(): Promise<number> {
  const supabase = createClient(await cookies());
  const { count } = await supabase
    .from("admins")
    .select("id", { count: "exact", head: true });

  return count ?? 0;
}
