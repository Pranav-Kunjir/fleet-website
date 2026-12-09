import type { MetadataRoute } from "next";
import { FLEET_EVENTS } from "@/app/lib/events";
import { SITE_URL } from "@/app/lib/site";

const SITE_LAST_MODIFIED = new Date("2026-01-15T07:00:00+05:30");

export default function sitemap(): MetadataRoute.Sitemap {
  const eventEntries: MetadataRoute.Sitemap = FLEET_EVENTS.map((event) => ({
    url: `${SITE_URL}/events/${event.slug}`,
    lastModified: new Date(event.updatedAt),
    changeFrequency: "weekly",
    priority: 0.8,
    images: [event.imageSrc],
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
    ...eventEntries,
  ];
}
