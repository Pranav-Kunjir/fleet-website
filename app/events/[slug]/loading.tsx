import Navbar, { BrandLogo } from "@/components/navbar/Navbar";
import { FLEET_SOCIAL_LINKS } from "@/app/lib/site";

/**
 * Instant skeleton shown the moment a visitor taps an event card, while the
 * server fetches the event + tiers and streams the real content in.
 */
export default function EventDetailLoading() {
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

      <main
        aria-busy="true"
        aria-label="Loading event details"
        className="relative z-10 mx-auto w-full max-w-[1140px] flex-1 animate-pulse px-4 pb-16 pt-28 sm:px-8 sm:pb-24 sm:pt-36"
      >
        {/* Breadcrumb placeholder */}
        <div className="mb-6 h-3 w-56 bg-white/10" />

        {/* Badges + title */}
        <div className="mb-6 flex flex-wrap gap-2.5">
          <div className="h-6 w-28 bg-white/10" />
          <div className="h-6 w-24 bg-white/10" />
          <div className="h-6 w-20 bg-white/10" />
        </div>
        <div className="mb-4 h-10 w-[85%] bg-white/10 sm:h-14" />
        <div className="mb-8 h-10 w-[55%] bg-white/10 sm:mb-10 sm:h-14" />

        {/* Hero photo */}
        <div className="mb-8 aspect-[16/9] w-full border border-white/5 bg-white/[0.06] sm:mb-10" />

        {/* Description + tickets | Details */}
        <div className="grid grid-cols-1 items-start gap-8 sm:gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="h-6 w-64 bg-white/10" />
            <div className="h-3 w-full bg-white/[0.07]" />
            <div className="h-3 w-11/12 bg-white/[0.07]" />
            <div className="h-3 w-4/5 bg-white/[0.07]" />
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="h-28 border border-white/10 bg-[#16131d]" />
              <div className="h-28 border border-white/10 bg-[#16131d]" />
            </div>
            <div className="h-36 border border-white/10 bg-[#16131d]" />
          </div>

          <div className="space-y-5 border border-white/10 bg-[#16131d] p-5 sm:p-6 lg:col-span-5">
            <div className="h-5 w-40 bg-white/10" />
            <div className="space-y-2">
              <div className="h-2.5 w-28 bg-white/10" />
              <div className="h-4 w-44 bg-white/10" />
              <div className="h-2.5 w-32 bg-white/[0.07]" />
            </div>
            <div className="space-y-2">
              <div className="h-2.5 w-28 bg-white/10" />
              <div className="h-4 w-48 bg-white/10" />
              <div className="h-2.5 w-36 bg-white/[0.07]" />
            </div>
            <div className="space-y-2">
              <div className="h-2.5 w-24 bg-white/10" />
              <div className="h-4 w-40 bg-white/10" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
