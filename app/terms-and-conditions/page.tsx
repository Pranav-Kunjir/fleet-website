import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { TERMS_AND_CONDITIONS } from "@/app/lib/legal";
import { SITE_NAME, SITE_URL } from "@/app/lib/site";

const pageTitle = "Terms & Conditions";
const pageDescription = TERMS_AND_CONDITIONS.description;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: TERMS_AND_CONDITIONS.path,
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: `${SITE_URL}${TERMS_AND_CONDITIONS.path}`,
    siteName: SITE_NAME,
    title: `${pageTitle} | ${SITE_NAME}`,
    description: pageDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: `${pageTitle} | ${SITE_NAME}`,
    description: pageDescription,
  },
};

export default function TermsAndConditionsPage() {
  return <LegalPage document={TERMS_AND_CONDITIONS} />;
}
