import type { Metadata } from "next";
import {
  Archivo,
  Cormorant_Garamond,
  Teko,
  Yellowtail,
} from "next/font/google";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_KEYWORDS,
  DEFAULT_TITLE,
  SITE_NAME,
  SITE_URL,
} from "@/app/lib/site";
import "./globals.css";

const archivoSans = Archivo({
  variable: "--font-sans-display",
  subsets: ["latin"],
  display: "swap",
});

const cormorantSerif = Cormorant_Garamond({
  variable: "--font-serif-display",
  subsets: ["latin"],
  display: "swap",
});

const tekoCondensed = Teko({
  variable: "--font-condensed-display",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

const yellowtailScript = Yellowtail({
  variable: "--font-script-logo",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  keywords: DEFAULT_KEYWORDS,
  applicationName: SITE_NAME,
  category: "Sports",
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
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${archivoSans.variable} ${cormorantSerif.variable} ${tekoCondensed.variable} ${yellowtailScript.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f3f3f1] text-[#111111]">
        {children}
      </body>
    </html>
  );
}
