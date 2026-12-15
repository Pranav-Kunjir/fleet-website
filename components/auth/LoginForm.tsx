"use client";

import { useActionState, useState } from "react";
import {
  signIn,
  signUp,
  type AuthActionState,
} from "@/app/login/actions";

const INITIAL_STATE: AuthActionState = { status: "idle", message: "" };

type Mode = "signin" | "signup";

const FIELD_CLASS =
  "w-full bg-[#f3f3f1] border border-black/10 px-4 py-3 text-[14px] font-medium text-[#111111] outline-none transition-colors duration-200 placeholder:text-black/35 focus:border-[#FF4438] focus:bg-white focus:ring-2 focus:ring-[#FF4438]/20";

const LABEL_CLASS =
  "flex flex-col gap-2 text-[10.5px] font-extrabold uppercase tracking-[-0.02em] text-[#111111]";

export interface LoginFormProps {
  /** Same-site path to land on after a successful sign in. */
  next?: string;
  /** Message passed through the URL, e.g. an expired email link. */
  notice?: string;
}

export default function LoginForm({ next = "/", notice }: LoginFormProps) {
  const [mode, setMode] = useState<Mode>("signin");
  // Both hooks run on every render; only the active mode's state is shown.
  const [signInState, signInAction, signInPending] = useActionState(
    signIn,
    INITIAL_STATE,
  );
  const [signUpState, signUpAction, signUpPending] = useActionState(
    signUp,
    INITIAL_STATE,
  );

  const state = mode === "signin" ? signInState : signUpState;
  const action = mode === "signin" ? signInAction : signUpAction;
  const pending = mode === "signin" ? signInPending : signUpPending;
  const message = state.message || notice || "";
  const tone = state.message ? state.status : "error";

  const switchMode = (nextMode: Mode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
  };

  return (
    <div className="w-full max-w-[420px] bg-white text-left text-[#111111] shadow-[0_18px_50px_rgba(0,0,0,0.35)] px-6 py-7 sm:px-8 sm:py-8">
      <div className="flex items-center gap-6 border-b border-black/10 mb-6">
        <button
          type="button"
          onClick={() => switchMode("signin")}
          aria-pressed={mode === "signin"}
          className={`-mb-px pb-3 text-[11px] font-extrabold uppercase tracking-[-0.02em] transition-colors duration-200 border-b-2 ${
            mode === "signin"
              ? "border-[#FF4438] text-[#111111]"
              : "border-transparent text-black/40 hover:text-[#111111]"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => switchMode("signup")}
          aria-pressed={mode === "signup"}
          className={`-mb-px pb-3 text-[11px] font-extrabold uppercase tracking-[-0.02em] transition-colors duration-200 border-b-2 ${
            mode === "signup"
              ? "border-[#FF4438] text-[#111111]"
              : "border-transparent text-black/40 hover:text-[#111111]"
          }`}
        >
          Create account
        </button>
      </div>

      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />

        <label className={LABEL_CLASS}>
          Email
          <input
            className={FIELD_CLASS}
            type="email"
            name="email"
            placeholder="you@example.com"
            autoComplete="email"
            inputMode="email"
            required
          />
        </label>

        <label className={LABEL_CLASS}>
          Password
          <input
            className={FIELD_CLASS}
            type="password"
            name="password"
            placeholder={
              mode === "signup" ? "At least 8 characters" : "Your password"
            }
            autoComplete={
              mode === "signup" ? "new-password" : "current-password"
            }
            minLength={mode === "signup" ? 8 : undefined}
            required
          />
        </label>

        {message && (
          <p
            role={tone === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`text-[12.5px] leading-[1.5] font-medium ${
              tone === "success" ? "text-[#1c7c4a]" : "text-[#c31f14]"
            }`}
          >
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-1 inline-flex h-[46px] w-full items-center justify-center gap-2 bg-[#FF4438] px-5 text-[11px] font-extrabold uppercase tracking-[-0.02em] text-white transition-colors duration-200 hover:bg-[#e63a2f] disabled:cursor-not-allowed disabled:bg-[#ff4438]/60"
        >
          <span
            className="h-1.5 w-1.5 rounded-full bg-white"
            aria-hidden="true"
          />
          {pending
            ? "Please wait…"
            : mode === "signin"
              ? "Sign in"
              : "Create account"}
        </button>
      </form>

      <p className="mt-5 text-[12px] leading-[1.6] text-black/55">
        {mode === "signin"
          ? "New to Fleet? Create an account with the tab above."
          : "Signing up lets you manage your Fleet events and runs."}
      </p>
    </div>
  );
}
