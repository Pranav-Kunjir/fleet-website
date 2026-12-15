import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Navbar, { BrandLogo } from "@/components/navbar/Navbar";
import Footer from "@/components/footer/Footer";
import SlideArrowButton from "@/components/ui/SlideArrowButton";
import LoginForm from "@/components/auth/LoginForm";
import { signOut } from "@/app/login/actions";
import { getViewer } from "@/app/lib/auth";
import { FLEET_SOCIAL_LINKS, SITE_NAME } from "@/app/lib/site";

export const metadata: Metadata = {
  title: "Member Login",
  description:
    "Sign in to your Fleet Pune account to manage your runs, events and member details.",
  alternates: {
    canonical: "/login",
  },
  robots: {
    index: false,
    follow: true,
  },
};

type LoginSearchParams = Record<string, string | string[] | undefined>;

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#0d0a12] text-[#F5F3EF]">
      <Navbar
        brand={<BrandLogo />}
        items={[
          { label: "HOME", href: "/" },
          { label: "EVENTS", href: "/events" },
          {
            label: "AROUNDU",
            href: FLEET_SOCIAL_LINKS.aroundu,
            external: true,
          },
        ]}
        action={{
          label: "JOIN WHATSAPP",
          href: FLEET_SOCIAL_LINKS.whatsapp,
          showIndicator: true,
          external: true,
        }}
      />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-16 pt-28 text-center sm:px-8 sm:pt-32">
        <p className="mb-2 font-serif text-[22px] text-[#FF4438] sm:text-[28px]">
          {SITE_NAME} · members
        </p>
        <h1 className="mb-4 font-sans text-[38px] font-black uppercase leading-[0.9] tracking-[-0.04em] sm:text-[54px] md:text-[64px]">
          YOUR PLACE ON
          <span className="block font-serif text-[34px] font-light normal-case tracking-[-0.01em] text-[#F5F3EF]/85 sm:text-[46px] md:text-[54px]">
            the start line
          </span>
        </h1>
        <p className="mb-9 max-w-[440px] font-sans text-[14.5px] leading-[1.6] text-white/70 sm:text-[16px]">
          Sign in to manage your runs, event entries and member details.
        </p>

        {/* Reading the session touches request cookies, so it streams in behind
            a Suspense boundary to keep the rest of the page static. */}
        <Suspense fallback={<LoginCardSkeleton />}>
          <LoginPanel searchParams={searchParams} />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}

function LoginCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-[330px] w-full max-w-[420px] animate-pulse bg-white/10"
    />
  );
}

async function LoginPanel({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}) {
  const [viewer, params] = await Promise.all([getViewer(), searchParams]);

  const rawNext = params.next;
  const requestedNext =
    typeof rawNext === "string" && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : undefined;

  const isAdmin = Boolean(viewer?.admin);
  // Admins land on the dashboard after signing in; everyone else goes home.
  const next = requestedNext ?? (isAdmin ? "/dashboard" : "/");

  const notice =
    params.error === "link_expired"
      ? "That link has expired or was already used. Sign in below, or create your account again."
      : undefined;

  if (!viewer) {
    return <LoginForm next={next} notice={notice} />;
  }

  const blockedFromDashboard = !isAdmin && requestedNext === "/dashboard";

  return (
    <div className="w-full max-w-[420px] bg-white px-6 py-7 text-left text-[#111111] shadow-[0_18px_50px_rgba(0,0,0,0.35)] sm:px-8 sm:py-8">
      <p className="font-serif text-[20px] text-[#FF4438]">You&apos;re in</p>
      <h2 className="mt-1 font-sans text-[22px] font-black uppercase leading-[1] tracking-[-0.03em]">
        Signed in as
      </h2>
      <p className="mt-2 break-all text-[14px] font-medium text-black/70">
        {viewer.user.email ?? viewer.user.id}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {isAdmin ? (
          <SlideArrowButton
            label="OPEN DASHBOARD"
            href="/dashboard"
            external={false}
            bgColor="#FF4438"
            textColor="#ffffff"
          />
        ) : (
          <SlideArrowButton
            label="BACK TO FLEET"
            href="/"
            external={false}
            bgColor="#111111"
            textColor="#ffffff"
          />
        )}

        <form action={signOut}>
          <button
            type="submit"
            className="inline-flex h-[42px] items-center justify-center border border-black/15 px-4 text-[10.5px] font-extrabold uppercase tracking-[-0.02em] text-[#111111] transition-colors duration-200 hover:border-[#FF4438] hover:text-[#FF4438]"
          >
            Sign out
          </button>
        </form>
      </div>

      {blockedFromDashboard && (
        <p
          role="status"
          className="mt-5 border-l-2 border-[#FF4438] bg-[#FFF4F2] py-2.5 pl-3 pr-2 text-[12.5px] leading-[1.55] text-[#8c1a12]"
        >
          This account isn&apos;t an admin, so the dashboard is locked. If you
          think this is a mistake, contact the website creator to be added.
        </p>
      )}

      <p className="mt-5 text-[12px] leading-[1.6] text-black/55">
        Head back to{" "}
        <Link href="/" className="underline decoration-[#FF4438] underline-offset-2">
          the homepage
        </Link>{" "}
        or browse{" "}
        <Link
          href="/events"
          className="underline decoration-[#FF4438] underline-offset-2"
        >
          upcoming events
        </Link>
        .
      </p>
    </div>
  );
}
