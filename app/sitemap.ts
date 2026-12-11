import type { MetadataRoute } from "next";
import { FLEET_EVENTS } from "@/app/lib/events";
import { LEGAL_EFFECTIVE_DATE } from "@/app/lib/legal";
import { SITE_URL } from "@/app/lib/site";

const SITE_LAST_MODIFIED = new Date("2026-12-11T00:00:00+05:30");
const LEGAL_LAST_MODIFIED = new Date(`${LEGAL_EFFECTIVE_DATE}T00:00:00+05:30`);

export default function sitemap(): MetadataRoute.Sitemap {
  const eventEntries: MetadataRoute.Sitemap = FLEET_EVENTS.map((event) => ({
    url: `${SITE_URL}/events/${event.slug}`,
    lastModified: new Date(event.updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [
    {
      url: SITE_URL,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/events`,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/privacy-policy`,
      lastModified: LEGAL_LAST_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms-and-conditions`,
      lastModified: LEGAL_LAST_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    ...eventEntries,
  ];
}
