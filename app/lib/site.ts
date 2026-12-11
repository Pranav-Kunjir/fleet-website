/**
 * Canonical public URL for Fleet Pune.
 * The live site is served from the www host, so every canonical, Open Graph,
 * sitemap, robots and structured-data URL uses it to avoid a redirect hop.
 */
export const SITE_URL = "https://www.fleetpune.in";

export const SITE_NAME = "Fleet Pune";

export const SITE_ALTERNATE_NAMES = [
  "Pune Fleet",
  "Fleet Club Pune",
  "Fleet Pune Sports Community",
];

/**
 * Search phrases the site is targeting. Used in the keywords metadata and
 * woven naturally into titles, descriptions, headings and structured data.
 */
export const DEFAULT_KEYWORDS = [
  "Fleet Pune",
  "Pune Fleet",
  "sporting community in Pune",
  "sports community in Pune",
  "find sporting community in Pune",
  "running club in Pune",
  "sports events in Pune",
  "weekend activities in Pune",
  "pickleball in Pune",
  "badminton in Pune",
  "football groups in Pune",
  "cycling groups in Pune",
  "things to do in Pune",
  "meet new people in Pune",
];

export const DEFAULT_TITLE =
  "Fleet Pune | Sporting Community in Pune, Running Club & Events";

export const DEFAULT_DESCRIPTION =
  "Fleet Pune (Pune Fleet) is Pune's sporting community for running, football, pickleball, badminton & cycling. Find your sporting community in Pune and join weekend events.";

export const FLEET_SOCIAL_LINKS = {
  whatsapp: "https://chat.whatsapp.com/JjWiqqEtATd4FxIgWjf61k",
  aroundu: "https://aroundu.in/club/fleet-pune",
  instagram: "https://www.instagram.com/fleet.pune/",
  maps: "https://maps.google.com/?q=Pune,+Maharashtra",
} as const;

/** Press coverage about Fleet Pune that the website links to. */
export const FLEET_PRESS_FEATURE = {
  headline:
    "From Screens to City Streets: How Pune Is Inspiring Gen Z to Get Moving",
  label: "NewsDive: From Screens to City Streets",
  url: "https://newsdive.net/2026/11/26/from-screens-to-city-streets-how-pune-is-inspiring-gen-z-to-get-moving/",
  publisher: "NewsDive",
  datePublished: "2026-11-26",
} as const;
