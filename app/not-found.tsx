import type { Metadata } from "next";
import Navbar, { BrandLogo } from "@/components/navbar/Navbar";
import Footer from "@/components/footer/Footer";
import SlideArrowButton from "@/components/ui/SlideArrowButton";
import { FLEET_SOCIAL_LINKS } from "@/app/lib/site";

export const metadata: Metadata = {
  title: "Page Not Found (404)",
  description:
    "The page you are looking for could not be found on Fleet Pune. Explore our sports community, running clubs and weekend events in Pune.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <div className="relative min-h-screen flex flex-col bg-[#0d0a12] text-[#F5F3EF]">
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

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4 sm:px-8 pt-28 pb-16">
        <p className="font-serif text-[22px] sm:text-[28px] text-[#FF4438] mb-2">
          404 · Off the track
        </p>
        <h1 className="font-sans font-black uppercase text-[42px] sm:text-[64px] md:text-[78px] leading-[0.9] tracking-[-0.04em] text-[#F5F3EF] mb-4">
          PAGE NOT FOUND
        </h1>
        <p className="font-sans text-[15px] sm:text-[16.5px] leading-[1.6] text-white/75 max-w-[460px] mb-8">
          We couldn&apos;t find the page you were looking for. Head back to the
          Fleet Pune homepage or explore our upcoming runs and weekend sports
          sessions in Pune.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5">
          <SlideArrowButton
            label="BACK TO HOME"
            href="/"
            external={false}
            bgColor="#FF4438"
            textColor="#ffffff"
          />
          <SlideArrowButton
            label="BROWSE EVENTS"
            href="/events"
            external={false}
            bgColor="#221e2b"
            textColor="#ffffff"
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
