import type { Metadata } from "next";
import Navbar, {
  BrandLogo,
  type NavItem,
  type NavbarAction,
} from "@/components/navbar/Navbar";
import Hero from "@/components/hero/Hero";
import AboutSection from "@/components/about/AboutSection";
import RecentEventsSection from "@/components/events/RecentEventsSection";
import QuoteManifestoSection from "@/components/manifesto/QuoteManifestoSection";
import Footer from "@/components/footer/Footer";
import PageThemeCanvas from "@/components/ui/PageThemeCanvas";
import type { CursorFrameItem } from "@/components/ui/CursorImageFrame";
import { JsonLd } from "@/components/seo/JsonLd";
import { getHomepageEventSlides } from "@/app/lib/events";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_KEYWORDS,
  DEFAULT_TITLE,
  FLEET_PRESS_FEATURE,
  FLEET_SOCIAL_LINKS,
  SITE_NAME,
  SITE_URL,
} from "@/app/lib/site";
import {
  getBreadcrumbSchema,
  getOrganizationSchema,
  getWebSiteSchema,
} from "@/app/lib/structured-data";

export const metadata: Metadata = {
  title: {
    absolute: DEFAULT_TITLE,
  },
  description: DEFAULT_DESCRIPTION,
  keywords: DEFAULT_KEYWORDS,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
};

const NAV_ITEMS: NavItem[] = [
  { label: "ABOUT", href: "#about" },
  { label: "EVENTS", href: "#runs" },
  { label: "MANIFESTO", href: "#manifesto" },
  { label: "AROUNDU", href: FLEET_SOCIAL_LINKS.aroundu, external: true },
];

const NAV_ACTION: NavbarAction = {
  label: "JOIN WHATSAPP",
  href: FLEET_SOCIAL_LINKS.whatsapp,
  showIndicator: true,
  external: true,
};

/**
 * Media frames cycled inside the cursor-following hero frame.
 * Supports `videoSrc` (.mp4/.webm looping muted with zero controls)
 * and `imageSrc` (.gif, .jpg, .png, .webp, .avif).
 */
const HERO_FRAMES: CursorFrameItem[] = [
  {
    id: "fleet-video-1",
    alt: "Runners in motion across Pune streets at sunrise",
    videoSrc:
      "https://assets.mixkit.co/videos/preview/mixkit-man-running-in-the-street-at-sunrise-40839-large.mp4",
    posterSrc:
      "https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "fleet-frame-2",
    alt: "Fleet Pune 7 AM 3K community run in Koregaon Park",
    imageSrc:
      "https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "fleet-video-2",
    alt: "Pace crew running together at a Fleet Pune session",
    videoSrc:
      "https://assets.mixkit.co/videos/preview/mixkit-woman-running-above-the-camera-on-a-running-track-32807-large.mp4",
    posterSrc:
      "https://images.unsplash.com/photo-1571008887538-b36bb32f4571?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "fleet-frame-4",
    alt: "Football and turf sports community in Pune",
    imageSrc:
      "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "fleet-frame-5",
    alt: "Weekend cricket and social sports meetup in Pune",
    imageSrc:
      "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80",
  },
];

const RECENT_EVENTS = getHomepageEventSlides();

export default function Home() {
  const structuredData = [
    getOrganizationSchema(),
    getWebSiteSchema(),
    getBreadcrumbSchema([{ name: "Home", path: "/" }]),
  ];

  return (
    <div className="relative min-h-screen flex flex-col">
      <JsonLd data={structuredData} />

      {/* Single continuous background canvas: Light (#f3f3f1) for Sections 1-2, Dark (#0d0a12) for Sections 3-4 + Footer */}
      <PageThemeCanvas darkTriggerId="runs" />

      <Navbar brand={<BrandLogo />} items={NAV_ITEMS} action={NAV_ACTION} />

      <main className="relative z-10 flex-1 flex flex-col">
        <Hero
          subtitleLines={[
            "Filling your weekend plan holes —",
            "Running, football, cricket & community",
          ]}
          headlineBold="PUTS PUNE"
          headlineLight="SPORTS IN"
          headlineSerif="MOVEMENT"
          frames={HERO_FRAMES}
          cta={{
            label: "Show up with Fleet",
            href: "#about",
            external: false,
          }}
        />

        <AboutSection
          id="about"
          eyebrow="Why we started Fleet"
          headingSans="BEYOND SPORTS AT"
          headingSerif="FLEET PUNE"
          descriptionLines={[
            "We all have a sport we grew up playing — then life happens,",
            "and you stop finding the people to play that sport with.",
            "Fleet is Pune's sporting community scaling across running, football & cricket.",
            "Come alone or with a friend — showing up might create a lifetime of memories.",
          ]}
          cta={{
            label: "JOIN WHATSAPP CREW",
            href: FLEET_SOCIAL_LINKS.whatsapp,
            external: true,
            bgColor: "#FF4438",
            textColor: "#ffffff",
          }}
          secondaryCta={{
            label: "CLUB ON AROUNDU",
            href: FLEET_SOCIAL_LINKS.aroundu,
            external: true,
            bgColor: "#111111",
            textColor: "#ffffff",
          }}
          pressLink={{
            label: FLEET_PRESS_FEATURE.label,
            href: FLEET_PRESS_FEATURE.url,
          }}
        />

        <RecentEventsSection
          id="runs"
          eyebrowLines={[
            "Come alone or with a friend, leave with a lot of memories.",
            "From early morning 3K runs to multi-sport weekends across Pune.",
          ]}
          headingSans="RECENT"
          headingSerif="EVENTS"
          events={RECENT_EVENTS}
          cta={{
            label: "EXPLORE ON AROUNDU",
            href: FLEET_SOCIAL_LINKS.aroundu,
            external: true,
            bgColor: "#FF4438",
            textColor: "#ffffff",
          }}
        />

        <QuoteManifestoSection
          id="manifesto"
          quoteLines={[
            "SHOW UP ONCE",
            "CREATE A LIFETIME",
            "OF MEMORIES",
          ]}
          subtitleLines={[
            "We all have a sport we grew up playing — before life happened.",
            "Running, football, cricket & weekend plans across Pune worth waking up for.",
          ]}
        />
      </main>

      <Footer />
    </div>
  );
}
