"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export interface AuthActionState {
  status: "idle" | "error" | "success";
  message: string;
}

const OK_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** Only allow same-site relative redirects, never `//evil.com` open redirects. */
function safeNextPath(value: string): string {
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

function friendlyError(message: string, fallback: string): string {
  if (message === "Invalid login credentials") {
    return "Those details didn't match. Check your email and password and try again.";
  }
  if (message === "Email not confirmed") {
    return "Please confirm your email first — check your inbox for the link we sent.";
  }
  if (message.toLowerCase().includes("already registered")) {
    return "That email already has an account. Sign in instead.";
  }
  return message || fallback;
}

async function getRequestOrigin(): Promise<string> {
  const headerStore = await headers();
  const origin = headerStore.get("origin");
  if (origin) return origin;

  const host = headerStore.get("host");
  if (!host) return "http://localhost:3000";

  const protocol = headerStore.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}`;
}

export async function signIn(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = readField(formData, "email").toLowerCase();
  const password = readField(formData, "password");
  const next = safeNextPath(readField(formData, "next"));

  if (!email || !password) {
    return {
      status: "error",
      message: "Enter your email and password to continue.",
    };
  }

  if (!OK_EMAIL.test(email)) {
    return {
      status: "error",
      message: "That email address doesn't look right.",
    };
  }

  const supabase = createClient(await cookies());
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return {
      status: "error",
      message: friendlyError(error.message, "We couldn't sign you in."),
    };
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function signUp(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = readField(formData, "email").toLowerCase();
  const password = readField(formData, "password");
  const next = safeNextPath(readField(formData, "next"));

  if (!email || !password) {
    return {
      status: "error",
      message: "Enter an email and a password to create your account.",
    };
  }

  if (!OK_EMAIL.test(email)) {
    return {
      status: "error",
      message: "That email address doesn't look right.",
    };
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      status: "error",
      message: `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`,
    };
  }

  const origin = await getRequestOrigin();
  const supabase = createClient(await cookies());
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    return {
      status: "error",
      message: friendlyError(error.message, "We couldn't create your account."),
    };
  }

  // With email confirmation enabled Supabase returns a user but no session.
  if (!data.session) {
    return {
      status: "success",
      message: `Almost there — we sent a confirmation link to ${email}. Open it to finish joining the Fleet.`,
    };
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function signOut(): Promise<void> {
  const supabase = createClient(await cookies());
  await supabase.auth.signOut();

  revalidatePath("/", "layout");
  redirect("/login");
}
